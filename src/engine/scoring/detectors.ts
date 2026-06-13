/**
 * Pattern DETECTORS — pure predicates over a decomposed winning hand.
 *
 * Each detector decides whether a scoring pattern is present and, if so, with
 * what multiplicity. Detectors return a pattern-id (matching the JSON tables)
 * so the scorer can read the value. They DO NOT know point values.
 *
 * Scope honesty: only the subset listed in `IMPLEMENTED_*` is detected. Many
 * MCR patterns (shifted chows, knitted straights, etc.) are NOT detected yet
 * and are marked implemented:false in mcr.scoring.json. This is deliberate and
 * documented — the engine is correct for what it claims, not exhaustive.
 */
import {
  type TileKind,
  type Suit,
  type Dragon,
  type Wind,
  kindIdOf,
  isHonor,
  isSuited,
  isTerminal,
  isTerminalOrHonor,
} from '../tiles';
import type { HandDecomposition, DecomposedMeld, ScoreContext } from '../types';

/** A detected pattern with its multiplicity (default 1). */
export interface DetectedPattern {
  readonly id: string;
  readonly count: number;
}

/** All tile kinds in a decomposition (melds + pair), flattened. */
function allKindsOf(d: HandDecomposition): TileKind[] {
  const out: TileKind[] = [];
  for (const m of d.melds) out.push(...m.tiles);
  if (d.pair) out.push(d.pair[0], d.pair[1]);
  return out;
}

function suitsPresent(kinds: readonly TileKind[]): Set<Suit> {
  const s = new Set<Suit>();
  for (const k of kinds) if (k.group === 'suit') s.add(k.suit);
  return s;
}

function hasHonor(kinds: readonly TileKind[]): boolean {
  return kinds.some((k) => isHonor(k));
}

function isDragonMeld(m: DecomposedMeld): Dragon | null {
  if (m.type === 'chow') return null;
  return m.kind.group === 'dragon' ? m.kind.dragon : null;
}

function isWindMeld(m: DecomposedMeld): Wind | null {
  if (m.type === 'chow') return null;
  return m.kind.group === 'wind' ? m.kind.wind : null;
}

function isPungLike(m: DecomposedMeld): boolean {
  return m.type === 'pung' || m.type === 'kong';
}

/**
 * Run all implemented detectors against a decomposition + context.
 * Returns the matched patterns (variant-agnostic ids; the scorer filters by
 * which ids exist & are implemented in the variant's table).
 */
export function detectPatterns(
  d: HandDecomposition,
  ctx: ScoreContext,
): DetectedPattern[] {
  const out: DetectedPattern[] = [];
  const add = (id: string, count = 1) => out.push({ id, count });

  const kinds = allKindsOf(d);
  const melds = d.melds;

  // --- Special hands ---
  if (d.special === 'thirteenOrphans') {
    add('thirteen_orphans');
    // Self-draw / context flags still apply below.
  }
  if (d.special === 'sevenPairs') {
    add('seven_pairs');
  }

  const isStandard = !d.special;

  // --- Suit composition ---
  const suits = suitsPresent(kinds);
  const honorsPresent = hasHonor(kinds);
  if (isStandard || d.special === 'sevenPairs') {
    if (suits.size === 1 && !honorsPresent) {
      add('full_flush'); // 清一色
    } else if (suits.size === 1 && honorsPresent) {
      add('half_flush'); // 混一色
    }
    if (suits.size <= 2 && suits.size >= 1 && !honorsPresent && suits.size === 1) {
      // handled by full_flush
    }
  }
  // One voided suit (exactly one of the three numbered suits is absent, hand
  // still uses suited tiles in >=1 suits). Common low-value pattern.
  if (suits.size === 2) add('one_voided_suit');
  // No honor tiles at all (无字 / all-simples-ish prerequisite).
  if (!honorsPresent && suits.size >= 1) add('no_honor_tiles');

  // All Honors (字一色): every tile an honor.
  if (kinds.length > 0 && kinds.every((k) => isHonor(k))) add('all_honors');

  // All Terminals (清幺九): every tile a terminal (no honors).
  if (kinds.length > 0 && kinds.every((k) => isTerminal(k))) add('all_terminals');

  // All Simples / no terminals-or-honors (断幺九).
  if (kinds.length > 0 && kinds.every((k) => isSuited(k) && !isTerminal(k))) {
    add('all_simples');
    add('no_terminals');
  }

  if (isStandard) {
    // --- Meld-shape patterns ---
    const pungLike = melds.filter(isPungLike);
    const chows = melds.filter((m) => m.type === 'chow');

    if (melds.length === 4 && pungLike.length === 4) {
      add('all_pungs'); // 对对和
    }
    if (melds.length === 4 && chows.length === 4) {
      // All chows (平和) — note real MCR/HK 平和 has extra constraints
      // (value pair etc.); this is a simplified detector. Documented as such.
      add('all_chows');
    }

    // Concealed pungs count (四暗刻 / 三暗刻 / 双暗刻).
    const concealedPungs = pungLike.filter((m) => m.concealed && m.type !== 'kong');
    const concealedPungLike = pungLike.filter((m) => m.concealed);
    if (concealedPungLike.length >= 4) add('four_concealed_pungs');
    else if (concealedPungLike.length === 3) add('three_concealed_pungs');
    else if (concealedPungLike.length === 2) add('two_concealed_pungs');
    void concealedPungs;

    // Kongs.
    const kongs = melds.filter((m) => m.type === 'kong');
    const concealedKongs = kongs.filter((m) => m.concealed);
    const meldedKongs = kongs.filter((m) => !m.concealed);
    if (kongs.length >= 4) add('four_kongs');
    else if (kongs.length === 3) add('three_kongs');
    if (concealedKongs.length >= 2) add('two_concealed_kongs');
    if (meldedKongs.length >= 2) add('two_melded_kongs');
    for (let i = 0; i < concealedKongs.length; i++) add('concealed_kong');
    for (let i = 0; i < meldedKongs.length; i++) add('melded_kong');
    // HK All Kongs / 18 arhats.
    if (kongs.length === 4) add('all_kongs');

    // --- Dragons ---
    const dragonMelds = pungLike
      .map(isDragonMeld)
      .filter((x): x is Dragon => x !== null);
    const dragonPairIsDragon = d.pair && d.pair[0].group === 'dragon';
    if (dragonMelds.length === 3) {
      add('big_three_dragons'); // 大三元
    } else if (dragonMelds.length === 2 && dragonPairIsDragon) {
      add('small_three_dragons'); // 小三元
      add('little_three_dragons');
      add('two_dragon_pungs');
    } else {
      if (dragonMelds.length >= 1) {
        add('dragon_pung', dragonMelds.length);
      }
      if (dragonMelds.length === 2) add('two_dragon_pungs');
    }

    // --- Winds ---
    const windMelds = pungLike
      .map(isWindMeld)
      .filter((x): x is Wind => x !== null);
    const windPairIsWind = d.pair && d.pair[0].group === 'wind';
    if (windMelds.length === 4) {
      add('big_four_winds'); // 大四喜
    } else if (windMelds.length === 3 && windPairIsWind) {
      add('small_four_winds'); // 小四喜
      add('little_four_winds');
    }
    // Seat & round wind pungs.
    if (windMelds.includes(ctx.seatWind)) add('seat_wind');
    if (windMelds.includes(ctx.roundWind)) {
      add('round_wind');
      add('prevalent_wind');
    }

    // Pung of terminals or honors (幺九刻) — count.
    const toh = pungLike.filter((m) => isTerminalOrHonor(m.kind)).length;
    if (toh >= 1) add('pung_of_terminals_or_honors', toh);

    // All Green (绿一色): only 2,3,4,6,8 bamboo and green dragon.
    if (isAllGreen(kinds)) add('all_green');
  }

  // --- Concealment / draw context (apply to standard & special) ---
  if (ctx.concealedHand) {
    add('concealed_hand'); // 门前清
    if (ctx.selfDraw) add('fully_concealed_hand'); // 不求人 (MCR)
  }
  if (ctx.selfDraw) add('self_drawn');
  if (ctx.isLastTile) {
    add(ctx.selfDraw ? 'last_tile_draw' : 'last_tile_claim');
  }
  if (ctx.isKongReplacement) add('out_with_replacement');
  if (ctx.isRobbingKong) add('robbing_the_kong');
  if (ctx.flowerCount > 0) {
    add('flower_tiles', ctx.flowerCount);
    add('flower_own', ctx.flowerCount);
  }

  return out;
}

const GREEN_BAMBOO_RANKS = new Set([2, 3, 4, 6, 8]);
function isAllGreen(kinds: readonly TileKind[]): boolean {
  if (kinds.length === 0) return false;
  return kinds.every((k) => {
    if (k.group === 'dragon') return k.dragon === 'green';
    if (k.group === 'suit') return k.suit === 'bamboo' && GREEN_BAMBOO_RANKS.has(k.rank);
    return false;
  });
}

void kindIdOf;
