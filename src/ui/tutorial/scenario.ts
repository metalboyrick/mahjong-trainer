/**
 * Deterministic, scripted scenarios for the interactive tutorial.
 *
 * WHY NOT a seed? `createGame(variant, seed)` deals a shuffled wall, which is
 * reproducible but not *controllable* — we cannot guarantee the human's hand is
 * "one tile from a pung" or "tenpai on a single tile" at the exact step we want
 * to teach it. Instead we build plain `GameState` values directly. `GameState`
 * is fully serializable data and every engine entry point we use
 * (`legalActions`, `applyAction`) is a pure function over it, so a hand-built
 * state is a first-class input — we are NOT forking engine rules, only choosing
 * the starting tiles. Each scenario is validated by tests that drive it through
 * the real engine.
 *
 * Tile-instance ids: the engine only requires ids be unique *within a state*
 * (they key hand/discard/meld membership). We allocate from a high base so they
 * never collide with the 0..143 ids `createGame` would produce, and so two
 * tiles of the same kind remain distinguishable for animations/selection.
 */
import {
  parseKindId,
  kindIdOf,
  compareTiles,
  type Tile,
  type GameState,
  type Player,
  type Variant,
  type Wind,
} from '../../engine';

let idCounter = 0;
/** Fresh, unique tile instance for a kind id (e.g. "d3", "we", "dr"). */
function t(kindId: string): Tile {
  const kind = parseKindId(kindId);
  return { id: 900000 + idCounter++, kindId: kindIdOf(kind), kind };
}
/** Build a sorted Tile[] from a space-separated kind-id spec. */
function tiles(spec: string): Tile[] {
  return spec
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(t)
    .sort(compareTiles);
}

const SEAT_WINDS: readonly Wind[] = ['east', 'south', 'west', 'north'];

/**
 * One AI opponent seat, given a concealed hand and discard river. We keep the
 * AI hands plausible but they never actually act in the tutorial — the
 * controller scripts every transition — so their exact contents only matter for
 * what is visible (face-down counts + rivers).
 */
function aiPlayer(id: number, handSpec: string, discardSpec = ''): Player {
  return {
    id,
    isHuman: false,
    seatWind: SEAT_WINDS[id]!,
    hand: tiles(handSpec),
    melds: [],
    flowers: [],
    discards: tiles(discardSpec),
  };
}

/** Shared base for every scenario: human is seat 0 / East / dealer. */
function baseState(variant: Variant, human: Player, others: Player[]): GameState {
  return {
    variant,
    seed: 0,
    // A non-empty wall so draws succeed; contents are scripted per scenario via
    // `withDraw`, so the literal tiles here are only a fallback.
    wall: tiles('c2 c5 b2 d6 b9 c8 d2 b4 c3 d7 b6 c9 d5 b8 c4 d3'),
    deadWall: tiles('f1 f2 f3 f4 s1 s2 s3 s4 d8 b1 c1 we ws ww'),
    players: [human, ...others] as Player[],
    currentPlayer: 0,
    phase: 'toDiscard',
    roundWind: 'east',
    dealer: 0,
    lastDiscard: null,
    pendingClaims: [],
    drewReplacement: false,
    result: null,
    turn: 1,
  };
}

/**
 * Replace the *front* of the wall so the next `Draw` yields exactly `kindId`.
 * Used so the scripted "take a turn" step draws a known, teachable tile.
 */
export function withNextDraw(state: GameState, kindId: string): GameState {
  return { ...state, wall: [t(kindId), ...state.wall] };
}

// ---------------------------------------------------------------------------
// The tutorial hand. One continuous HK hand carries the whole arc so the learner
// builds a single hand from "this is your hand" through "declare a win".
//
// Human concealed start (13 tiles), seat 0 / East:
//   d2 d3 d4   b6 b7 b8   c5 c5 c5   dr dr   we we
//   = one chow (dots), one chow (bamboo), one pung (chars 5), a Red-Dragon pair,
//     and an East-wind pair. That is FOUR-sets-worth minus one set: the hand is
//     two pairs away from completion and visually clean for teaching.
//
// Arc:
//  - Step "draw": draw a known tile (d8, useless) and discard it -> teaches the
//    draw/discard turn without changing hand shape.
//  - Step "claim pung": an opponent discards we (East wind); the human pungs it,
//    turning the we-we pair into an exposed pung. Now: 3 chows-worth? no — now
//    melded we-pung + d-chow + b-chow + c-pung + dr-dr pair = FOUR sets + pair
//    ... that would already be a win. We instead make the claim leave the hand
//    one tile short so the "ready hand" and "declare win" steps have meaning:
//    after pung-ing East, hand holds d2 d3 d4 b6 b7 b8 c5 c5 c5 dr dr — that is
//    3 sets + a pair already complete? No: melded pung counts as the 4th set, so
//    after the East pung the player would be COMPLETE. To preserve a teaching
//    gap we use a different claim tile (below).
// ---------------------------------------------------------------------------

/**
 * Full scenario state machine inputs. The controller (useTutorialGame) advances
 * through these scripted states; each is produced by the engine's applyAction
 * from the previous one EXCEPT the initial build.
 */
export interface TutorialScenario {
  variant: Variant;
  /** Initial state: human to discard, holding the teaching hand + a drawn tile. */
  initial: GameState;
}

/**
 * Build the scenario, engineered (and engine-verified, see scenario.test.ts) so
 * the learner builds ONE continuous hand across the whole arc.
 *
 * Counts (a player to-discard holds 14; pung removes 2 from hand; a self-draw
 * win with one claimed meld needs 10 concealed + the drawn tile):
 *
 *   start (toDiscard, 14):
 *     d2 d3 d4  b6 b7 b8  c5 c5  dr dr  ws ws  b9   + we(drawn dud)
 *     = 13 keepers + 1 dud.
 *
 *   1. DISCARD the dud `we`  -> 13 concealed.
 *   2. opponent discards `ws`; PUNG it -> ws exposed pung,
 *        11 concealed: d2 d3 d4 b6 b7 b8 c5 c5 dr dr b9
 *   3. DISCARD the surplus `b9` -> 10 concealed TENPAI:
 *        d2 d3 d4 b6 b7 b8 c5 c5 dr dr  (shanpon wait on c5 / dr)
 *   4. DRAW `c5` -> self-draw WIN:
 *        dots-chow + bamboo-chow + c5-pung + dr-pair + ws-pung = 4 sets + pair.
 *
 * Every tile shown is teachable: two suits as chows, a triplet, two pairs, and
 * an honor pung claimed from a discard.
 */
export function buildTutorialScenario(variant: Variant = 'hk'): TutorialScenario {
  idCounter = 0; // deterministic ids per build

  // 13 keepers + 1 freshly-drawn dud (`we`, East wind single) = 14 to discard.
  const humanHand = tiles('d2 d3 d4 b6 b7 b8 c5 c5 dr dr ws ws b9 we');

  const human: Player = {
    id: 0,
    isHuman: true,
    seatWind: 'east',
    hand: humanHand,
    melds: [],
    flowers: [],
    discards: [],
  };

  // Opponents: plausible concealed hands (face-down) + a couple of discards each
  // so the rivers aren't empty. The "right" seat (seat 1) is the one who will
  // discard the ws we teach the pung on — scripted by the controller.
  const right = aiPlayer(1, 'b2 b3 b5 c1 c2 c8 d1 d6 d9 we ww wn dg', 'b1 c9');
  const across = aiPlayer(2, 'd5 d7 b1 b4 c3 c6 c7 we ww dg dw f1 s2', 'd8 wn');
  const left = aiPlayer(3, 'd1 d2 b9 b8 c4 c4 c9 ws ww dw dg dg dr', 'c1 b2');

  const initial = baseState(variant, human, [right, across, left]);
  return { variant, initial };
}

/** The kind id of the tile the human pungs in the claim step. */
export const PUNG_TILE_KIND = 'ws';
/** The kind id of the winning self-draw tile. */
export const WIN_TILE_KIND = 'c5';
/** The dud tile the human discards in the first turn (the just-drawn East). */
export const DUD_DISCARD_KIND = 'we';
/** The surplus tile discarded after the pung to reach a ready (tenpai) hand. */
export const SURPLUS_DISCARD_KIND = 'b9';
/** Seat that discards the pung tile in the scripted scenario (the right seat). */
export const PUNG_DISCARDER_SEAT = 1;
