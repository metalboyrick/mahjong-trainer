/**
 * Meld detection / validation and the standard-hand decomposition engine.
 *
 * Two layers:
 *   1. Low-level predicates on tile KINDS (isChow/isPung/isKong) and a
 *      tile-count multiset helper used everywhere.
 *   2. `decomposeStandard` — exhaustively finds all ways a set of concealed
 *      tiles can split into N complete melds + 1 pair. This is the backbone of
 *      win detection and tenpai/shanten reasoning.
 *
 * All pure. Operates on TileKind (faces), not instances, because completeness
 * is a property of faces. Instance-level concerns (which physical tile) are
 * handled by the state machine, not here.
 */
import {
  type Tile,
  type TileKind,
  type Suit,
  kindIdOf,
  parseKindId,
  isSuited,
} from './tiles';

/** A multiset of tile kinds keyed by canonical kindId -> count. */
export type TileCounts = Map<string, number>;

/** Build a {@link TileCounts} multiset from tiles or kinds. */
export function countTiles(tiles: readonly Tile[]): TileCounts {
  const m: TileCounts = new Map();
  for (const t of tiles) m.set(t.kindId, (m.get(t.kindId) ?? 0) + 1);
  return m;
}

export function countKinds(kinds: readonly TileKind[]): TileCounts {
  const m: TileCounts = new Map();
  for (const k of kinds) {
    const id = kindIdOf(k);
    m.set(id, (m.get(id) ?? 0) + 1);
  }
  return m;
}

function cloneCounts(c: TileCounts): TileCounts {
  return new Map(c);
}

function totalCount(c: TileCounts): number {
  let n = 0;
  for (const v of c.values()) n += v;
  return n;
}

/** Three identical kinds = pung. */
export function isPung(a: TileKind, b: TileKind, c: TileKind): boolean {
  return kindIdOf(a) === kindIdOf(b) && kindIdOf(b) === kindIdOf(c);
}

/** Four identical kinds = kong. */
export function isKong(tiles: readonly TileKind[]): boolean {
  if (tiles.length !== 4) return false;
  const id = kindIdOf(tiles[0]!);
  return tiles.every((t) => kindIdOf(t) === id);
}

/**
 * Three consecutive same-suit kinds = chow. Order-independent. Honors/bonus
 * tiles can never chow.
 */
export function isChow(a: TileKind, b: TileKind, c: TileKind): boolean {
  if (!isSuited(a) || !isSuited(b) || !isSuited(c)) return false;
  const sa = a as Extract<TileKind, { group: 'suit' }>;
  const sb = b as Extract<TileKind, { group: 'suit' }>;
  const sc = c as Extract<TileKind, { group: 'suit' }>;
  if (sa.suit !== sb.suit || sb.suit !== sc.suit) return false;
  const ranks = [sa.rank, sb.rank, sc.rank].sort((x, y) => x - y);
  return ranks[1] === ranks[0]! + 1 && ranks[2] === ranks[1]! + 1;
}

/** Helper: the suited kind one rank above, if valid (rank <= 8). */
function suitedAt(suit: Suit, rank: number): TileKind | null {
  if (rank < 1 || rank > 9) return null;
  return { group: 'suit', suit, rank };
}

/**
 * Decompose a multiset into all valid `(melds[], pair)` standard groupings,
 * where every meld is a chow or pung (kongs are handled separately — a declared
 * kong counts as one "set" supplied via `fixedSets`). Returns the list of
 * distinct decompositions; empty if none exist.
 *
 * `requiredSets` is how many chow/pung sets must be formed from `counts`
 * (i.e. 4 minus the number of already-melded sets). The remaining tiles must
 * form exactly `requiredSets` melds + one pair.
 *
 * This is the classic recursive multiset cover. It's exponential in the worst
 * case but trivially fast for a 14-tile hand.
 */
export function decomposeStandard(
  counts: TileCounts,
  requiredSets: number,
): StandardGrouping[] {
  const tilesLeft = totalCount(counts);
  // Each set is 3 tiles, pair is 2.
  if (tilesLeft !== requiredSets * 3 + 2) return [];

  const results: StandardGrouping[] = [];
  const seen = new Set<string>();

  // Try every kind as the pair, then cover the rest with melds.
  for (const [pairId, cnt] of counts) {
    if (cnt < 2) continue;
    const rest = cloneCounts(counts);
    rest.set(pairId, cnt - 2);
    if (rest.get(pairId) === 0) rest.delete(pairId);
    const meldSets = coverWithMelds(rest, requiredSets);
    for (const melds of meldSets) {
      const key = groupingKey(pairId, melds);
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({ pairKindId: pairId, melds });
    }
  }
  return results;
}

/** A pung/chow within a grouping, described by kindIds. */
export interface GroupingMeld {
  readonly type: 'pung' | 'chow';
  readonly kindIds: readonly [string, string, string];
}

export interface StandardGrouping {
  readonly pairKindId: string;
  readonly melds: readonly GroupingMeld[];
}

/**
 * Recursively cover `counts` with exactly `need` melds (pung or chow).
 * Returns all distinct meld-set coverings.
 */
function coverWithMelds(counts: TileCounts, need: number): GroupingMeld[][] {
  if (need === 0) {
    return totalCount(counts) === 0 ? [[]] : [];
  }
  // Pick the lexicographically smallest remaining kindId to anchor — this
  // canonicalizes recursion and prunes permutations.
  let anchor: string | null = null;
  for (const id of sortedKeys(counts)) {
    if ((counts.get(id) ?? 0) > 0) {
      anchor = id;
      break;
    }
  }
  if (anchor === null) return [];

  const out: GroupingMeld[][] = [];

  // Option A: pung of the anchor kind.
  if ((counts.get(anchor) ?? 0) >= 3) {
    const next = cloneCounts(counts);
    next.set(anchor, next.get(anchor)! - 3);
    const meld: GroupingMeld = {
      type: 'pung',
      kindIds: [anchor, anchor, anchor],
    };
    for (const tail of coverWithMelds(next, need - 1)) out.push([meld, ...tail]);
  }

  // Option B: chow starting at the anchor (only for suited tiles).
  const kind = parseKindId(anchor);
  if (kind.group === 'suit') {
    const k2 = suitedAt(kind.suit, kind.rank + 1);
    const k3 = suitedAt(kind.suit, kind.rank + 2);
    if (k2 && k3) {
      const id2 = kindIdOf(k2);
      const id3 = kindIdOf(k3);
      if ((counts.get(id2) ?? 0) >= 1 && (counts.get(id3) ?? 0) >= 1) {
        const next = cloneCounts(counts);
        next.set(anchor, next.get(anchor)! - 1);
        next.set(id2, next.get(id2)! - 1);
        next.set(id3, next.get(id3)! - 1);
        const meld: GroupingMeld = { type: 'chow', kindIds: [anchor, id2, id3] };
        for (const tail of coverWithMelds(next, need - 1)) out.push([meld, ...tail]);
      }
    }
  }

  return out;
}

function sortedKeys(counts: TileCounts): string[] {
  return [...counts.keys()].sort(compareKindId);
}

/** Compare two kindIds in canonical suit/honor order for stable recursion. */
function compareKindId(a: string, b: string): number {
  return rankKindId(a) - rankKindId(b);
}

function rankKindId(id: string): number {
  const k = parseKindId(id);
  switch (k.group) {
    case 'suit': {
      const base = k.suit === 'dots' ? 0 : k.suit === 'bamboo' ? 10 : 20;
      return base + k.rank;
    }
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

function groupingKey(pairId: string, melds: readonly GroupingMeld[]): string {
  const meldKeys = melds
    .map((m) => `${m.type}:${m.kindIds.join(',')}`)
    .sort()
    .join('|');
  return `P${pairId}#${meldKeys}`;
}
