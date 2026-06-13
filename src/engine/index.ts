/**
 * Public engine API.
 *
 * This is the ONLY surface the frontend should import from. It is framework-free
 * (no React) and composed of pure functions + plain data types. See
 * ENGINE_NOTES.md at the repo root for the full guide.
 *
 * Quick start:
 *
 *   import { createGame, applyAction, legalActions, chooseAction } from './engine';
 *
 *   let state = createGame('hk', 12345);
 *   const moves = legalActions(state, state.currentPlayer);
 *   state = applyAction(state, moves[0]);
 *
 *   // Drive an AI seat:
 *   const ai = chooseAction(state, 1, legalActions(state, 1));
 *   state = applyAction(state, ai);
 */

// ---- Core types ----
export type {
  Tile,
  TileKind,
  Suit,
  Wind,
  Dragon,
  Flower,
  Season,
} from './tiles';
export type {
  Variant,
  Meld,
  MeldType,
  KongKind,
  Player,
  Phase,
  PendingClaim,
  HandResult,
  GameState,
  Action,
  ScoreContext,
  HandDecomposition,
  DecomposedMeld,
} from './types';
export { ActionType } from './types';

// ---- Tile model ----
export {
  buildFullSet,
  allKinds,
  kindIdOf,
  parseKindId,
  isBonus,
  isHonor,
  isSuited,
  isTerminal,
  isTerminalOrHonor,
  compareTiles,
  FULL_SET_SIZE,
} from './tiles';

// ---- Asset mapping (Wikimedia MJ*.svg; CC BY-SA 4.0 — see TILES_LICENSE.md) ----
export { assetFilename, assetPath, ASSET_BASE } from './assets';

// ---- Deterministic RNG (for reproducible games/tests) ----
export { createRng, shuffle } from './rng';

// ---- Meld detection / hand decomposition ----
export {
  countTiles,
  countKinds,
  isChow,
  isPung,
  isKong,
  decomposeStandard,
} from './melds';

// ---- Win detection ----
export { isWinningHand, decomposeWinningHand } from './win';

// ---- Legal moves & claim priority ----
export { legalActions, resolveClaims, chowCompletions, seatToLeftOf } from './legal';

// ---- Game state machine ----
export { createGame, applyAction, autoReplaceFlowers } from './game';

// ---- Scoring (data-driven; values live in scoring/*.json) ----
export { scoreHand } from './scoring/score';
export type { ScoreBreakdown, ScoredPattern, PaymentResult } from './scoring/score';
export { getTable, indexTable, valueOf } from './scoring/tables';
export type { ScoringTable, ScoringPattern } from './scoring/tables';

// ---- AI opponents ----
export { chooseAction } from './ai/ai';
export { estimateShanten } from './ai/shanten';
