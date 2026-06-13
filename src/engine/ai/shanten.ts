/**
 * Lightweight shanten / hand-efficiency estimation for the AI.
 *
 * "Shanten" = number of tile-swaps away from a complete (winning-shaped) hand.
 * 0 = tenpai (one tile from winning). A true shanten calculator is involved;
 * this is a SIMPLIFIED standard-form estimator good enough to drive sensible
 * discards. It does NOT account for seven-pairs / thirteen-orphans shapes in
 * the estimate (those are rare AI targets), and it is a heuristic upper-bounded
 * search, not a proven-optimal calculator. Honestly: it is "decent", not expert.
 */
import { type Tile, type TileKind, kindIdOf, parseKindId } from '../tiles';
import { countTiles, type TileCounts } from '../melds';

/**
 * Estimate standard-form shanten for a concealed hand given how many melds are
 * already locked. Lower is better; 0 = tenpai, -1 = complete.
 *
 * Approach: greedy/recursive best decomposition counting complete melds,
 * partial melds (pairs / two-tile protorun), and a pair. Formula:
 *   shanten = (neededSets*2) - 2*melds - max(partials+hasPair adjustments)
 * implemented via a small recursive search over the count vector.
 */
export function estimateShanten(
  hand: readonly Tile[],
  meldedSets: number,
): number {
  const counts = countTiles(hand);
  const needSets = 4 - meldedSets;
  let best = Number.POSITIVE_INFINITY;

  // Try each kind (or none) as the pair, search melds+partials on the rest.
  const ids = [...counts.keys()];
  const tryWithPair = (pairId: string | null) => {
    const c: TileCounts = new Map(counts);
    if (pairId) {
      const n = c.get(pairId)!;
      if (n < 2) return;
      c.set(pairId, n - 2);
    }
    const { sets, partials } = bestSetsPartials(c, needSets);
    const hasPair = pairId ? 1 : 0;
    // Standard shanten formula.
    const usefulPartials = Math.min(partials, needSets - sets);
    let sh = (needSets - sets) * 2 - usefulPartials - hasPair;
    if (sh < -1) sh = -1;
    best = Math.min(best, sh);
  };

  tryWithPair(null);
  for (const id of ids) if ((counts.get(id) ?? 0) >= 2) tryWithPair(id);

  return best === Number.POSITIVE_INFINITY ? needSets * 2 : best;
}

/**
 * Greedy-ish recursive count of the maximum (complete sets, partial sets) we
 * can carve from a count multiset. Partials = pairs or two-tile proto-runs.
 */
function bestSetsPartials(
  counts: TileCounts,
  cap: number,
): { sets: number; partials: number } {
  // Find anchor (lowest remaining kind).
  let anchor: string | null = null;
  for (const id of sortedIds(counts)) {
    if ((counts.get(id) ?? 0) > 0) {
      anchor = id;
      break;
    }
  }
  if (anchor === null) return { sets: 0, partials: 0 };

  let best = { sets: 0, partials: 0 };
  const consider = (next: TileCounts, dSets: number, dPart: number) => {
    const sub = bestSetsPartials(next, cap);
    const sets = sub.sets + dSets;
    const partials = sub.partials + dPart;
    if (better(sets, partials, best.sets, best.partials, cap)) {
      best = { sets, partials };
    }
  };

  const n = counts.get(anchor)!;
  const kind = parseKindId(anchor);

  // Complete pung.
  if (n >= 3) {
    const c = dec(counts, anchor, 3);
    consider(c, 1, 0);
  }
  // Complete chow.
  if (kind.group === 'suit' && kind.rank <= 7) {
    const id2 = kindIdOf({ group: 'suit', suit: kind.suit, rank: kind.rank + 1 });
    const id3 = kindIdOf({ group: 'suit', suit: kind.suit, rank: kind.rank + 2 });
    if ((counts.get(id2) ?? 0) >= 1 && (counts.get(id3) ?? 0) >= 1) {
      const c = dec(dec(dec(counts, anchor, 1), id2, 1), id3, 1);
      consider(c, 1, 0);
    }
  }
  // Partial pair.
  if (n >= 2) consider(dec(counts, anchor, 2), 0, 1);
  // Partial proto-run (adjacent or gap).
  if (kind.group === 'suit') {
    const idAdj = kind.rank <= 8 ? kindIdOf({ group: 'suit', suit: kind.suit, rank: kind.rank + 1 }) : null;
    const idGap = kind.rank <= 7 ? kindIdOf({ group: 'suit', suit: kind.suit, rank: kind.rank + 2 }) : null;
    if (idAdj && (counts.get(idAdj) ?? 0) >= 1) consider(dec(dec(counts, anchor, 1), idAdj, 1), 0, 1);
    else if (idGap && (counts.get(idGap) ?? 0) >= 1) consider(dec(dec(counts, anchor, 1), idGap, 1), 0, 1);
  }
  // Skip this single tile (isolated).
  consider(dec(counts, anchor, 1), 0, 0);

  return best;
}

function better(s1: number, p1: number, s2: number, p2: number, cap: number): boolean {
  const e1 = s1 * 2 + Math.min(p1, cap - s1);
  const e2 = s2 * 2 + Math.min(p2, cap - s2);
  return e1 > e2;
}

function dec(counts: TileCounts, id: string, by: number): TileCounts {
  const c = new Map(counts);
  const n = (c.get(id) ?? 0) - by;
  if (n <= 0) c.delete(id);
  else c.set(id, n);
  return c;
}

function sortedIds(counts: TileCounts): string[] {
  return [...counts.keys()].sort((a, b) => rank(a) - rank(b));
}

function rank(id: string): number {
  const k = parseKindId(id);
  switch (k.group) {
    case 'suit':
      return (k.suit === 'dots' ? 0 : k.suit === 'bamboo' ? 10 : 20) + k.rank;
    case 'wind':
      return 30 + ['east', 'south', 'west', 'north'].indexOf(k.wind);
    case 'dragon':
      return 40 + ['red', 'green', 'white'].indexOf(k.dragon);
    case 'flower':
      return 50;
    case 'season':
      return 60;
  }
}

/** Number of distinct kinds adjacent-or-equal that connect to a tile (used to rank discards). */
export function connectionScore(hand: readonly Tile[], tile: Tile): number {
  const counts = countTiles(hand);
  const k = tile.kind;
  if (k.group !== 'suit') {
    // Honor: only connects to copies of itself.
    return (counts.get(tile.kindId) ?? 0) - 1;
  }
  let score = (counts.get(tile.kindId) ?? 0) - 1; // pairs/triplets
  for (const dr of [-2, -1, 1, 2]) {
    const r = k.rank + dr;
    if (r < 1 || r > 9) continue;
    const id = kindIdOf({ group: 'suit', suit: k.suit, rank: r });
    if ((counts.get(id) ?? 0) > 0) score += dr === -1 || dr === 1 ? 2 : 1;
  }
  return score;
}

export type { TileKind };
