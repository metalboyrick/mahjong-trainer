/**
 * Tile model for a full 144-tile Mahjong set.
 *
 * Set composition (144 tiles):
 *   - 3 suits (dots / bamboo / characters), ranks 1-9, x4 each  => 108
 *   - 4 winds (E/S/W/N) x4                                       =>  16
 *   - 3 dragons (Red/Green/White) x4                            =>  12
 *   - 4 flowers x1                                              =>   4
 *   - 4 seasons x1                                              =>   4
 *                                                                  ---
 *                                                                  144
 *
 * Tile IDENTITY ("kind") vs tile INSTANCE:
 *   - A {@link TileKind} is the canonical face (e.g. "3 of dots", "East wind").
 *     There are 34 suited/honor kinds + 8 bonus (flower/season) kinds = 42.
 *   - A {@link Tile} is a concrete instance in a game, with a unique numeric
 *     `id` (0..143) so two copies of the same kind are distinguishable. This
 *     matters for animation, "which physical tile" tracking, and dedup.
 *
 * All functions here are PURE. No React, no I/O.
 */

/** The three numbered suits. */
export type Suit = 'dots' | 'bamboo' | 'characters';

/** Honor categories. */
export type Wind = 'east' | 'south' | 'west' | 'north';
export type Dragon = 'red' | 'green' | 'white';

/** Bonus tile categories (do not form melds). */
export type Flower = 'plum' | 'orchid' | 'chrysanthemum' | 'bamboo';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/**
 * Canonical, comparable string id for a tile FACE (kind).
 *
 * Scheme (stable, human-readable, sortable within group):
 *   - Suited:  `d1`..`d9` (dots), `b1`..`b9` (bamboo), `c1`..`c9` (characters)
 *   - Winds:   `we` `ws` `ww` `wn`
 *   - Dragons: `dr` (red/中) `dg` (green/發) `dw` (white/白)
 *   - Flowers: `f1`(plum) `f2`(orchid) `f3`(chrysanthemum) `f4`(bamboo)
 *   - Seasons: `s1`(spring) `s2`(summer) `s3`(autumn) `s4`(winter)
 *
 * NOTE: dots uses prefix `d`; the red dragon is `dr` and white dragon `dw`.
 * These never collide because suited ids are always `d`+digit while dragons are
 * `d`+letter. Use the discriminated {@link TileKind} object for type-safe logic;
 * the string id is for serialization, map keys, and equality.
 */
export type TileKindId = string;

/** Discriminated union describing a tile face. */
export type TileKind =
  | { group: 'suit'; suit: Suit; rank: number } // rank 1..9
  | { group: 'wind'; wind: Wind }
  | { group: 'dragon'; dragon: Dragon }
  | { group: 'flower'; flower: Flower }
  | { group: 'season'; season: Season };

/** A concrete tile instance in a game. */
export interface Tile {
  /** Unique instance id, 0..143. Distinguishes the 4 copies of a kind. */
  readonly id: number;
  /** Canonical face id (see {@link TileKindId}). */
  readonly kindId: TileKindId;
  /** Structured face description. */
  readonly kind: TileKind;
}

const WINDS: readonly Wind[] = ['east', 'south', 'west', 'north'];
const DRAGONS: readonly Dragon[] = ['red', 'green', 'white'];
const SUITS: readonly Suit[] = ['dots', 'bamboo', 'characters'];
const FLOWERS: readonly Flower[] = ['plum', 'orchid', 'chrysanthemum', 'bamboo'];
const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

const SUIT_PREFIX: Record<Suit, string> = {
  dots: 'd',
  bamboo: 'b',
  characters: 'c',
};
const WIND_SUFFIX: Record<Wind, string> = {
  east: 'e',
  south: 's',
  west: 'w',
  north: 'n',
};
const DRAGON_SUFFIX: Record<Dragon, string> = {
  red: 'r',
  green: 'g',
  white: 'w',
};
const FLOWER_INDEX: Record<Flower, number> = {
  plum: 1,
  orchid: 2,
  chrysanthemum: 3,
  bamboo: 4,
};
const SEASON_INDEX: Record<Season, number> = {
  spring: 1,
  summer: 2,
  autumn: 3,
  winter: 4,
};

/** Build the canonical kind id string for a {@link TileKind}. */
export function kindIdOf(kind: TileKind): TileKindId {
  switch (kind.group) {
    case 'suit':
      return `${SUIT_PREFIX[kind.suit]}${kind.rank}`;
    case 'wind':
      return `w${WIND_SUFFIX[kind.wind]}`;
    case 'dragon':
      return `d${DRAGON_SUFFIX[kind.dragon]}`;
    case 'flower':
      return `f${FLOWER_INDEX[kind.flower]}`;
    case 'season':
      return `s${SEASON_INDEX[kind.season]}`;
  }
}

/** Parse a canonical kind id back into a structured {@link TileKind}. */
export function parseKindId(id: TileKindId): TileKind {
  const head = id[0];
  const tail = id.slice(1);

  if (head === 'w') {
    const wind = (Object.keys(WIND_SUFFIX) as Wind[]).find(
      (w) => WIND_SUFFIX[w] === tail,
    );
    if (wind) return { group: 'wind', wind };
    throw new Error(`Invalid wind id: ${id}`);
  }
  if (head === 'f') {
    const flower = (Object.keys(FLOWER_INDEX) as Flower[]).find(
      (f) => String(FLOWER_INDEX[f]) === tail,
    );
    if (flower) return { group: 'flower', flower };
    throw new Error(`Invalid flower id: ${id}`);
  }
  if (head === 's') {
    const season = (Object.keys(SEASON_INDEX) as Season[]).find(
      (s) => String(SEASON_INDEX[s]) === tail,
    );
    if (season) return { group: 'season', season };
    throw new Error(`Invalid season id: ${id}`);
  }
  // `d` is ambiguous: dots-suit (digit) vs dragon (letter).
  if (head === 'd' && /[a-z]/.test(tail)) {
    const dragon = (Object.keys(DRAGON_SUFFIX) as Dragon[]).find(
      (d) => DRAGON_SUFFIX[d] === tail,
    );
    if (dragon) return { group: 'dragon', dragon };
    throw new Error(`Invalid dragon id: ${id}`);
  }
  // Suited tile.
  const suit = (Object.keys(SUIT_PREFIX) as Suit[]).find(
    (s) => SUIT_PREFIX[s] === head,
  );
  const rank = Number(tail);
  if (suit && Number.isInteger(rank) && rank >= 1 && rank <= 9) {
    return { group: 'suit', suit, rank };
  }
  throw new Error(`Invalid tile kind id: ${id}`);
}

/** True if the kind is a flower or season (a "bonus" tile). */
export function isBonus(kind: TileKind): boolean {
  return kind.group === 'flower' || kind.group === 'season';
}

/** True if the kind is an honor (wind or dragon). */
export function isHonor(kind: TileKind): boolean {
  return kind.group === 'wind' || kind.group === 'dragon';
}

/** True if the kind is a suited tile (dots/bamboo/characters). */
export function isSuited(kind: TileKind): boolean {
  return kind.group === 'suit';
}

/** True if the kind is a terminal (rank 1 or 9 of a suit). */
export function isTerminal(kind: TileKind): boolean {
  return kind.group === 'suit' && (kind.rank === 1 || kind.rank === 9);
}

/** True if terminal OR honor (the "幺九" set). */
export function isTerminalOrHonor(kind: TileKind): boolean {
  return isTerminal(kind) || isHonor(kind);
}

/**
 * The 42 distinct non-instance kinds, in canonical order:
 * dots 1-9, bamboo 1-9, characters 1-9, winds E S W N, dragons R G W,
 * flowers 1-4, seasons 1-4.
 */
export function allKinds(): TileKind[] {
  const kinds: TileKind[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 9; rank++) {
      kinds.push({ group: 'suit', suit, rank });
    }
  }
  for (const wind of WINDS) kinds.push({ group: 'wind', wind });
  for (const dragon of DRAGONS) kinds.push({ group: 'dragon', dragon });
  for (const flower of FLOWERS) kinds.push({ group: 'flower', flower });
  for (const season of SEASONS) kinds.push({ group: 'season', season });
  return kinds;
}

/**
 * Build the full 144-tile set as concrete {@link Tile} instances with stable,
 * deterministic ids (0..143). Suited/honor kinds get 4 copies; bonus kinds get 1.
 *
 * Ordering is deterministic so that, combined with a seeded shuffle, an entire
 * game is reproducible from (variant, seed).
 */
export function buildFullSet(): Tile[] {
  const tiles: Tile[] = [];
  let id = 0;
  for (const kind of allKinds()) {
    const copies = isBonus(kind) ? 1 : 4;
    const kindId = kindIdOf(kind);
    for (let c = 0; c < copies; c++) {
      tiles.push({ id: id++, kindId, kind });
    }
  }
  return tiles;
}

/** Convenience: count of tiles in a complete set (144). */
export const FULL_SET_SIZE = 144;

/**
 * Canonical sort comparator for tiles, by group then face, for stable hand
 * display and deterministic algorithms. Dots < bamboo < characters < winds <
 * dragons < flowers < seasons; within group by rank/index.
 */
export function compareTiles(a: Tile, b: Tile): number {
  const ga = groupOrder(a.kind);
  const gb = groupOrder(b.kind);
  if (ga !== gb) return ga - gb;
  return faceOrder(a.kind) - faceOrder(b.kind);
}

function groupOrder(k: TileKind): number {
  switch (k.group) {
    case 'suit':
      return k.suit === 'dots' ? 0 : k.suit === 'bamboo' ? 1 : 2;
    case 'wind':
      return 3;
    case 'dragon':
      return 4;
    case 'flower':
      return 5;
    case 'season':
      return 6;
  }
}

function faceOrder(k: TileKind): number {
  switch (k.group) {
    case 'suit':
      return k.rank;
    case 'wind':
      return WINDS.indexOf(k.wind);
    case 'dragon':
      return DRAGONS.indexOf(k.dragon);
    case 'flower':
      return FLOWER_INDEX[k.flower];
    case 'season':
      return SEASON_INDEX[k.season];
  }
}
