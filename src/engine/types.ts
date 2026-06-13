/**
 * Core engine types: Variant, Meld, Player, GameState, Action.
 *
 * These are the public contract the frontend drives. Everything here is plain
 * data (serializable); the engine API consumes and returns these by value.
 */
import type { Tile, TileKind, Wind } from './tiles';

/** Supported rule variants. */
export type Variant = 'hk' | 'mcr';

/** Kinds of meld a player can form/expose. */
export type MeldType =
  | 'chow' // 3 consecutive suited tiles (順子)
  | 'pung' // 3 identical tiles (刻子)
  | 'kong'; // 4 identical tiles (槓)

/** How a kong was formed (affects scoring/concealment). */
export type KongKind =
  | 'concealed' // 暗槓: 4 self-drawn, declared concealed
  | 'exposed' // 明槓: pung claimed-from-discard then upgraded, or melded directly
  | 'added'; // 加槓 / 小明槓: 4th tile added to an existing exposed pung

/**
 * A meld held by a player. `concealed` melds (e.g. a concealed kong, or melds
 * that are part of a fully concealed hand) matter for scoring.
 */
export interface Meld {
  readonly type: MeldType;
  /** The tiles comprising the meld (3 for chow/pung, 4 for kong). */
  readonly tiles: readonly Tile[];
  /** True if formed without claiming an opponent's discard. */
  readonly concealed: boolean;
  /** For kongs only: how it was formed. */
  readonly kongKind?: KongKind;
  /**
   * If claimed from a discard, the seat index the tile came from (0..3).
   * Undefined for self-formed concealed melds.
   */
  readonly claimedFrom?: number;
}

/** A seated player. */
export interface Player {
  /** Seat index 0..3 (0 is conventionally the human / South-screen seat). */
  readonly id: number;
  readonly isHuman: boolean;
  /** This player's seat wind for the current hand. */
  readonly seatWind: Wind;
  /** Concealed tiles in hand (not yet melded). Sorted by convention. */
  readonly hand: readonly Tile[];
  /** Exposed and concealed melds. */
  readonly melds: readonly Meld[];
  /** Flower/season bonus tiles collected (set aside, replaced from dead wall). */
  readonly flowers: readonly Tile[];
  /** Tiles this player has discarded, in order (their discard river). */
  readonly discards: readonly Tile[];
}

/** Phase of the hand's state machine. */
export type Phase =
  | 'dealing' // initial deal + flower replacement in progress
  | 'toDraw' // current player must draw (or declare a concealed/added kong)
  | 'toDiscard' // current player drew and must now discard (or kong/win)
  | 'awaitingClaims' // a tile was discarded; others may claim/pass
  | 'handOver' // hand finished (someone won, or wall exhausted = draw)
  | 'gameOver'; // optional terminal (not all games track a match)

/**
 * A claim a non-current player has registered against the last discard during
 * the `awaitingClaims` phase. The engine resolves these by priority.
 */
export interface PendingClaim {
  readonly playerId: number;
  readonly type: 'win' | 'pung' | 'kong' | 'chow';
  /**
   * For chow: which of the (up to 3) tile pairs from hand completes the run,
   * expressed as the two hand-tile ids used. Disambiguates multiple chows.
   */
  readonly chowTiles?: readonly [number, number];
}

/** Reason a hand ended. */
export interface HandResult {
  readonly winnerId: number | null; // null = exhaustive draw (荒牌)
  readonly variant: Variant;
  /** Present only when winnerId !== null. */
  readonly score?: import('./scoring/score').ScoreBreakdown;
  /** Whether the win was self-drawn (vs. won off a discard). */
  readonly selfDraw?: boolean;
  /** Seat that discarded the winning tile, if applicable. */
  readonly discarderId?: number;
}

/** Full, serializable game state. */
export interface GameState {
  readonly variant: Variant;
  readonly seed: number;
  /** Live wall: tiles still to be drawn (front). */
  readonly wall: readonly Tile[];
  /**
   * Dead wall: reserved tiles for flower/kong replacement draws. Conventionally
   * 14 tiles. We draw replacements from the BACK of this array.
   */
  readonly deadWall: readonly Tile[];
  readonly players: readonly Player[];
  /** Seat whose turn it is (0..3). */
  readonly currentPlayer: number;
  readonly phase: Phase;
  /** The round/prevalent wind (圈風). */
  readonly roundWind: Wind;
  /** Index of the dealer seat (莊家). */
  readonly dealer: number;
  /** The most recent discard awaiting claims (tile + who discarded it). */
  readonly lastDiscard: { readonly tile: Tile; readonly playerId: number } | null;
  /** Claims registered so far this discard window. */
  readonly pendingClaims: readonly PendingClaim[];
  /** True if the next tile drawn is a kong/flower replacement (海底/槓 context). */
  readonly drewReplacement: boolean;
  /** Set when phase === 'handOver' or 'gameOver'. */
  readonly result: HandResult | null;
  /** Monotonic action counter, useful for UI keys and debugging. */
  readonly turn: number;
}

/**
 * Discriminant for {@link Action}. String-valued so the wire/JSON form is stable
 * (`ActionType.Draw === 'draw'`) while call sites use named members instead of
 * magic strings.
 */
export enum ActionType {
  Draw = 'draw',
  Discard = 'discard',
  DeclareKong = 'declareKong',
  ReplaceFlower = 'replaceFlower',
  Claim = 'claim',
  Pass = 'pass',
  DeclareWin = 'declareWin',
  ResolveClaims = 'resolveClaims',
}

/**
 * Actions the frontend (or AI) dispatches via `applyAction`.
 * Each action names the acting `playerId` for validation.
 */
export type Action =
  | { type: ActionType.Draw; playerId: number }
  | { type: ActionType.Discard; playerId: number; tileId: number }
  | { type: ActionType.DeclareKong; playerId: number; tileIds: readonly number[]; kind: KongKind }
  | { type: ActionType.ReplaceFlower; playerId: number }
  | { type: ActionType.Claim; claim: PendingClaim }
  | { type: ActionType.Pass; playerId: number }
  | { type: ActionType.DeclareWin; playerId: number }
  | { type: ActionType.ResolveClaims };

/** Context passed to the scorer beyond the tiles themselves. */
export interface ScoreContext {
  readonly variant: Variant;
  readonly seatWind: Wind;
  readonly roundWind: Wind;
  readonly selfDraw: boolean;
  readonly concealedHand: boolean; // no claimed melds at all (門前清)
  readonly winningTile: Tile;
  readonly isLastTile: boolean; // 海底/河底
  readonly isKongReplacement: boolean; // 槓上開花
  readonly isRobbingKong: boolean; // 搶槓
  readonly flowerCount: number;
  readonly isDealer: boolean;
}

/** Result of a winning-hand decomposition: groups + pair (or a special hand). */
export interface HandDecomposition {
  /** Standard form: four "sets" (chow/pung/kong) and one pair. */
  readonly melds: readonly DecomposedMeld[];
  readonly pair: readonly [TileKind, TileKind] | null;
  /** Non-standard special form, if the hand is one (e.g. thirteen orphans). */
  readonly special?: 'thirteenOrphans' | 'sevenPairs';
}

/** A meld as identified during win-decomposition (by kind, concealment-aware). */
export interface DecomposedMeld {
  readonly type: MeldType;
  readonly kind: TileKind; // representative kind (for pung/kong); for chow, the lowest
  readonly tiles: readonly TileKind[];
  readonly concealed: boolean;
}
