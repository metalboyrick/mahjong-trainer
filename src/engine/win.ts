/**
 * Win detection.
 *
 * `isWinningHand` answers: do these concealed tiles + already-declared melds
 * form a legal winning shape under the variant? It returns the set of valid
 * decompositions (a hand can decompose multiple ways; the scorer picks the
 * best-scoring one).
 *
 * Shapes supported:
 *   - Standard: 4 melds + 1 pair (melds may be chow/pung/kong).
 *   - Seven Pairs (七對): 7 distinct pairs. (MCR yaku; also common in HK house
 *     rules. The variant config decides whether it's scorable.)
 *   - Thirteen Orphans (十三幺 / 十三么): the 13 terminal-or-honor kinds plus one
 *     duplicate.
 *
 * Pure functions over tile instances; internally reasons on kinds.
 */
import {
  type Tile,
  type TileKind,
  kindIdOf,
  parseKindId,
  isTerminalOrHonor,
} from './tiles';
import type { Meld, HandDecomposition, DecomposedMeld } from './types';
import {
  countTiles,
  decomposeStandard,
  type StandardGrouping,
} from './melds';

/** The 13 unique terminal/honor kinds required for Thirteen Orphans. */
const THIRTEEN_ORPHAN_IDS: readonly string[] = [
  'd1',
  'd9',
  'b1',
  'b9',
  'c1',
  'c9',
  'we',
  'ws',
  'ww',
  'wn',
  'dr',
  'dg',
  'dw',
];

/**
 * Determine whether (concealedTiles + melds) is a winning hand.
 *
 * @param concealedTiles The player's concealed tiles INCLUDING the winning tile,
 *        EXCLUDING tiles already locked in `melds` and EXCLUDING flowers.
 * @param melds Already-declared melds (each consumes one of the 4 set slots;
 *        a kong still counts as exactly one set).
 * @returns All valid decompositions (possibly empty).
 */
export function decomposeWinningHand(
  concealedTiles: readonly Tile[],
  melds: readonly Meld[],
): HandDecomposition[] {
  const decomps: HandDecomposition[] = [];

  // --- Special hands require a fully concealed 14-tile hand (no prior melds) ---
  if (melds.length === 0) {
    const counts = countTiles(concealedTiles);

    // Thirteen Orphans: exactly the 13 orphan kinds present, one of them twice.
    if (concealedTiles.length === 14 && isThirteenOrphans(counts)) {
      decomps.push({ melds: [], pair: null, special: 'thirteenOrphans' });
    }

    // Seven Pairs: 14 tiles forming 7 pairs (all counts === 2).
    if (concealedTiles.length === 14 && isSevenPairs(counts)) {
      decomps.push({ melds: [], pair: null, special: 'sevenPairs' });
    }
  }

  // --- Standard 4-melds-and-a-pair ---
  const declaredSets = melds.length; // each meld = one set slot
  const requiredSets = 4 - declaredSets;
  if (requiredSets >= 0) {
    const counts = countTiles(concealedTiles);
    const groupings = decomposeStandard(counts, requiredSets);
    for (const g of groupings) {
      decomps.push(standardToDecomposition(g, melds));
    }
  }

  return decomps;
}

/** Boolean convenience wrapper. */
export function isWinningHand(
  concealedTiles: readonly Tile[],
  melds: readonly Meld[],
): boolean {
  return decomposeWinningHand(concealedTiles, melds).length > 0;
}

function isThirteenOrphans(counts: Map<string, number>): boolean {
  // Must contain exactly the 13 orphan ids, with total 14, all orphan ids
  // present at least once and exactly one present twice.
  let total = 0;
  let pairs = 0;
  for (const [id, c] of counts) {
    const kind = parseKindId(id);
    if (!isTerminalOrHonor(kind)) return false;
    if (!THIRTEEN_ORPHAN_IDS.includes(id)) return false;
    total += c;
    if (c === 2) pairs++;
    else if (c !== 1) return false;
  }
  const distinct = counts.size;
  return total === 14 && distinct === 13 && pairs === 1;
}

function isSevenPairs(counts: Map<string, number>): boolean {
  if (counts.size !== 7) return false;
  for (const c of counts.values()) {
    if (c !== 2) return false;
  }
  return true;
}

function standardToDecomposition(
  g: StandardGrouping,
  declared: readonly Meld[],
): HandDecomposition {
  const fromConcealed: DecomposedMeld[] = g.melds.map((m) => {
    const kinds = m.kindIds.map((id) => parseKindId(id));
    return {
      type: m.type,
      kind: lowestKind(kinds),
      tiles: kinds,
      concealed: true,
    };
  });

  const fromDeclared: DecomposedMeld[] = declared.map((m) => {
    const kinds = m.tiles.map((t) => t.kind);
    return {
      type: m.type,
      kind: lowestKind(kinds),
      tiles: kinds,
      concealed: m.concealed,
    };
  });

  const pairKind = parseKindId(g.pairKindId);
  return {
    melds: [...fromDeclared, ...fromConcealed],
    pair: [pairKind, pairKind],
  };
}

/** Lowest-ranked kind of a meld, used as its representative (chow start). */
function lowestKind(kinds: readonly TileKind[]): TileKind {
  let best = kinds[0]!;
  for (const k of kinds) {
    if (rankKey(k) < rankKey(best)) best = k;
  }
  return best;
}

function rankKey(k: TileKind): number {
  const id = kindIdOf(k);
  return id.charCodeAt(0) * 100 + (Number(id.slice(1)) || id.charCodeAt(1) || 0);
}
