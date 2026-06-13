/**
 * The scorer: turns a winning hand + context into a points/faan breakdown.
 *
 * Pipeline:
 *   1. Decompose the winning hand (may yield several groupings).
 *   2. For each grouping, run detectors -> matched pattern ids.
 *   3. Read each matched pattern's VALUE from the variant JSON table (only
 *      `implemented` rows are awarded; unknown ids are ignored).
 *   4. Sum (respecting per-tile / per-occurrence multipliers).
 *   5. Keep the HIGHEST-scoring grouping.
 *   6. Enforce the variant minimum (excluding flowers if configured).
 *   7. Compute payments (MCR additive model / HK doubling model).
 *
 * NOTE on MCR "non-repeat principle": a fully correct MCR scorer must apply the
 * official exclusion rules (a higher pattern absorbs the lower ones it implies).
 * This engine applies a few obvious exclusions (e.g. big/little three dragons
 * suppress dragon_pung) inside the detectors, but does NOT implement the full
 * MCR exclusion lattice. This is called out in ENGINE_NOTES. The sum is
 * therefore an APPROXIMATION for hands with overlapping patterns.
 */
import type { Tile } from '../tiles';
import type {
  Meld,
  ScoreContext,
  Variant,
  HandDecomposition,
} from '../types';
import { decomposeWinningHand } from '../win';
import { detectPatterns } from './detectors';
import { getTable, indexTable, type ScoringPattern } from './tables';

export interface ScoredPattern {
  readonly id: string;
  readonly name_en: string;
  readonly name_zh?: string;
  readonly unitValue: number;
  readonly count: number;
  readonly subtotal: number;
}

export interface ScoreBreakdown {
  readonly variant: Variant;
  readonly unit: 'faan' | 'points';
  /** Patterns awarded (after table lookup & filtering). */
  readonly patterns: readonly ScoredPattern[];
  /** Total faan/points from patterns, EXCLUDING flowers. */
  readonly handTotal: number;
  /** Flower/bonus contribution (kept separate; never counts toward minimum). */
  readonly flowerTotal: number;
  /** handTotal + flowerTotal. */
  readonly grandTotal: number;
  /** True if grandTotal (per minimum rules) meets the variant minimum. */
  readonly meetsMinimum: boolean;
  readonly minimumRequired: number;
  /** Payment summary (see PaymentResult). */
  readonly payment: PaymentResult;
  /** Which decomposition was chosen (for UI explanation). */
  readonly decomposition: HandDecomposition;
}

export interface PaymentResult {
  readonly model: 'mcr' | 'doubling';
  /** What the discarder pays (0 if self-draw or N/A). */
  readonly fromDiscarder: number;
  /** What each non-winning, non-discarding player pays. */
  readonly fromEachOther: number;
  /** Total the winner collects. */
  readonly winnerReceives: number;
  /** True if HK limit cap was applied. */
  readonly cappedAtLimit?: boolean;
}

const FLOWER_IDS = new Set(['flower_tiles', 'flower_own']);

/**
 * Score a winning hand. Returns null if the tiles do NOT form a winning shape.
 * (Does not throw on a non-win; throws only on malformed input.)
 */
export function scoreHand(
  concealedTiles: readonly Tile[],
  melds: readonly Meld[],
  ctx: ScoreContext,
): ScoreBreakdown | null {
  const decomps = decomposeWinningHand(concealedTiles, melds);
  if (decomps.length === 0) return null;

  const table = getTable(ctx.variant);
  const index = indexTable(ctx.variant);

  let best: ScoreBreakdown | null = null;
  for (const d of decomps) {
    const detected = detectPatterns(d, ctx);
    const scored: ScoredPattern[] = [];
    const seen = new Set<string>();

    for (const det of detected) {
      const pat = index.get(det.id);
      if (!pat || pat.implemented !== true) continue; // only awarded patterns
      // Dedup non-multiplying patterns (a detector might add twice across paths).
      if (!pat.perTile && !pat.perOccurrence && seen.has(det.id)) continue;
      seen.add(det.id);

      const count = pat.perTile || pat.perOccurrence ? det.count : 1;
      scored.push(toScored(pat, count));
    }

    const flowerTotal = scored
      .filter((s) => FLOWER_IDS.has(s.id))
      .reduce((a, s) => a + s.subtotal, 0);
    const handTotal = scored
      .filter((s) => !FLOWER_IDS.has(s.id))
      .reduce((a, s) => a + s.subtotal, 0);
    const grandTotal = handTotal + flowerTotal;

    const minBasis = table.flowersCountTowardMinimum ? grandTotal : handTotal;
    const meetsMinimum = minBasis >= table.minimumToWin;

    const payment = computePayment(ctx.variant, handTotal, flowerTotal, ctx, scored);

    const breakdown: ScoreBreakdown = {
      variant: ctx.variant,
      unit: table.unit,
      patterns: scored,
      handTotal,
      flowerTotal,
      grandTotal,
      meetsMinimum,
      minimumRequired: table.minimumToWin,
      payment,
      decomposition: d,
    };

    if (best === null || breakdown.grandTotal > best.grandTotal) best = breakdown;
  }

  return best;
}

/** Look up the payout for a faan count in the HK table (highest row <= faan). */
function lookupPayout(
  payout: { base: number; limitFaan: number; table: { faan: number; payout: number }[] },
  faan: number,
): number {
  const capped = Math.min(faan, payout.limitFaan);
  let best = payout.base;
  for (const row of payout.table) {
    if (row.faan <= capped) best = row.payout;
  }
  return best;
}

function toScored(pat: ScoringPattern, count: number): ScoredPattern {
  const out: ScoredPattern = {
    id: pat.id,
    name_en: pat.name_en,
    unitValue: pat.value,
    count,
    subtotal: pat.value * count,
  };
  return pat.name_zh ? { ...out, name_zh: pat.name_zh } : out;
}

/**
 * Compute payments.
 *
 * MCR: discard -> discarder pays (handTotal + 8), others pay 8 each. Self-draw
 *   -> each of the 3 others pays (handTotal + 8). Flowers add 1 pt each and are
 *   paid by everyone (included in handTotal-style additive per official rules
 *   flowers count as points; here we fold flowerTotal into the per-player base).
 *
 * HK: payout = base * 2^min(faan, limitFaan). On discard the discarder pays the
 *   full amount; on self-draw all three pay the full amount each. (Dealer-double
 *   and reduced-share house variants are NOT applied — caller's responsibility.)
 */
function computePayment(
  variant: Variant,
  handTotal: number,
  flowerTotal: number,
  ctx: ScoreContext,
  scored: readonly ScoredPattern[],
): PaymentResult {
  if (variant === 'mcr') {
    const base = 8; // MCR fixed base each player pays
    const points = handTotal + flowerTotal;
    if (ctx.selfDraw) {
      const each = points + base;
      return {
        model: 'mcr',
        fromDiscarder: 0,
        fromEachOther: each,
        winnerReceives: each * 3,
      };
    }
    const fromDiscarder = points + base;
    const fromEachOther = base;
    return {
      model: 'mcr',
      fromDiscarder,
      fromEachOther,
      winnerReceives: fromDiscarder + fromEachOther * 2,
    };
  }

  // HK: look the faan up in the configured faan->units payout table.
  const table = getTable('hk');
  const payout = table.payout!;
  const isLimit = scored.some((s) => {
    const p = table.patterns.find((q) => q.id === s.id);
    return p?.limit === true;
  });
  const rawFaan = handTotal + flowerTotal;
  const faanForPayout = isLimit ? payout.limitFaan : Math.min(rawFaan, payout.limitFaan);
  const amount = lookupPayout(payout, faanForPayout);
  const capped = isLimit || rawFaan >= payout.limitFaan;

  if (ctx.selfDraw) {
    return {
      model: 'doubling',
      fromDiscarder: 0,
      fromEachOther: amount,
      winnerReceives: amount * 3,
      cappedAtLimit: capped,
    };
  }
  return {
    model: 'doubling',
    fromDiscarder: amount,
    fromEachOther: 0,
    winnerReceives: amount,
    cappedAtLimit: capped,
  };
}
