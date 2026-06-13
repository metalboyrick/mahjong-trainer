/**
 * Game state machine — the reducer-style pure API the frontend drives.
 *
 *   createGame(variant, seed) -> GameState
 *   applyAction(state, action) -> GameState   (never mutates `state`)
 *
 * The flow per hand:
 *   dealing -> (auto flower replacement) -> toDiscard for dealer
 *   toDiscard -> discard -> awaitingClaims
 *   awaitingClaims -> claims registered -> resolveClaims action -> either a
 *     claim is applied (claimer becomes current, melds the tile) or play passes
 *     to the next seat in 'toDraw'.
 *   toDraw -> draw -> (flower auto-replace) -> toDiscard
 *
 * Flower handling: any flower/season drawn is set aside and a replacement is
 * drawn from the dead wall, repeating until a non-flower is held.
 *
 * IMPORTANT SCOPE NOTE: this machine implements the core legal loop (draw,
 * discard, claim pung/kong/chow, self-draw & discard win, flower replacement,
 * concealed/added kong, exhaustive draw). It does NOT implement multi-hand
 * match rotation (dealer rotation, prevailing-wind advance) — `phase:'gameOver'`
 * and match bookkeeping are left to the caller. One hand = one game here.
 */
import {
  type Tile,
  type Wind,
  buildFullSet,
  isBonus,
  compareTiles,
} from './tiles';
import { createRng, shuffle } from './rng';
import type {
  GameState,
  Action,
  Player,
  Variant,
  Meld,
  PendingClaim,
  KongKind,
  ScoreContext,
  HandResult,
} from './types';
import { ActionType } from './types';
import { resolveClaims, seatToLeftOf } from './legal';
import { scoreHand } from './scoring/score';
import { isWinningHand } from './win';

const SEATS = 4;
const SEAT_WINDS: readonly Wind[] = ['east', 'south', 'west', 'north'];
const DEAD_WALL_SIZE = 14;

/**
 * Create a fresh single-hand game. Seat 0 is the human; seat 0 is dealer (East)
 * and the round wind is East by default. Fully determined by (variant, seed).
 */
export function createGame(variant: Variant, seed: number): GameState {
  const rng = createRng(seed >>> 0);
  const full = buildFullSet();
  const shuffled = shuffle(full, rng);

  // Split off the dead wall (back 14 tiles).
  const deadWall = shuffled.slice(shuffled.length - DEAD_WALL_SIZE);
  let wall = shuffled.slice(0, shuffled.length - DEAD_WALL_SIZE);

  // Deal 13 to each player (dealer's 14th comes via their first draw — we model
  // the dealer as drawing to 14 at the start of their turn for uniformity).
  const hands: Tile[][] = [[], [], [], []];
  for (let round = 0; round < 13; round++) {
    for (let s = 0; s < SEATS; s++) {
      hands[s]!.push(wall[0]!);
      wall = wall.slice(1);
    }
  }

  const players: Player[] = [];
  for (let s = 0; s < SEATS; s++) {
    players.push({
      id: s,
      isHuman: s === 0,
      seatWind: SEAT_WINDS[s]!,
      hand: hands[s]!.slice().sort(compareTiles),
      melds: [],
      flowers: [],
      discards: [],
    });
  }

  let state: GameState = {
    variant,
    seed: seed >>> 0,
    wall,
    deadWall,
    players,
    currentPlayer: 0, // dealer (East)
    phase: 'dealing',
    roundWind: 'east',
    dealer: 0,
    lastDiscard: null,
    pendingClaims: [],
    drewReplacement: false,
    result: null,
    turn: 0,
  };

  // Resolve initial flowers for every player (replace from dead wall), then the
  // dealer draws to 14 and we enter toDiscard.
  state = replaceAllInitialFlowers(state);
  state = dealerInitialDraw(state);
  return state;
}

/** Re-export so callers can enumerate without importing legal.ts directly. */
export { legalActions } from './legal';

/**
 * Apply an action, returning a NEW state. Throws if the action is illegal in
 * the current phase (defensive — callers should pick from `legalActions`).
 */
export function applyAction(state: GameState, action: Action): GameState {
  switch (action.type) {
    case ActionType.Draw:
      return doDraw(state, action.playerId);
    case ActionType.Discard:
      return doDiscard(state, action.playerId, action.tileId);
    case ActionType.DeclareKong:
      return doDeclareKong(state, action.playerId, action.tileIds, action.kind);
    case ActionType.ReplaceFlower:
      return autoReplaceFlowers(state, action.playerId);
    case ActionType.Claim:
      return registerClaim(state, action.claim);
    case ActionType.Pass:
      return registerPass(state, action.playerId);
    case ActionType.DeclareWin:
      return doDeclareWin(state, action.playerId, true);
    case ActionType.ResolveClaims:
      return doResolveClaims(state);
  }
}

// ---------------------------------------------------------------------------
// Internal helpers (all pure: produce new state objects)
// ---------------------------------------------------------------------------

function withPlayer(
  state: GameState,
  id: number,
  update: (p: Player) => Player,
): GameState {
  const players = state.players.map((p) => (p.id === id ? update(p) : p));
  return { ...state, players };
}

function drawFromDeadWall(state: GameState): { tile: Tile; state: GameState } {
  const dw = state.deadWall;
  if (dw.length === 0) throw new Error('Dead wall exhausted');
  const tile = dw[dw.length - 1]!;
  return { tile, state: { ...state, deadWall: dw.slice(0, dw.length - 1) } };
}

function drawFromWall(state: GameState): { tile: Tile | null; state: GameState } {
  if (state.wall.length === 0) return { tile: null, state };
  const tile = state.wall[0]!;
  return { tile, state: { ...state, wall: state.wall.slice(1) } };
}

/** Replace every initial flower for all seats (during dealing). */
function replaceAllInitialFlowers(state: GameState): GameState {
  let s = state;
  for (let seat = 0; seat < SEATS; seat++) {
    s = autoReplaceFlowers(s, seat);
  }
  return s;
}

/**
 * While `playerId` holds any bonus tile in hand, set it aside and draw a
 * replacement from the dead wall.
 */
export function autoReplaceFlowers(state: GameState, playerId: number): GameState {
  let s = state;
  for (;;) {
    const p = s.players[playerId]!;
    const flowerIdx = p.hand.findIndex((t) => isBonus(t.kind));
    if (flowerIdx === -1) break;
    const flower = p.hand[flowerIdx]!;
    const { tile, state: s2 } = drawFromDeadWall(s);
    s = withPlayer(s2, playerId, (pp) => ({
      ...pp,
      hand: [...pp.hand.filter((t) => t.id !== flower.id), tile].sort(compareTiles),
      flowers: [...pp.flowers, flower],
    }));
  }
  return s;
}

/** Dealer draws their 14th tile and enters toDiscard. */
function dealerInitialDraw(state: GameState): GameState {
  const ready: GameState = { ...state, currentPlayer: state.dealer, phase: 'toDraw' };
  return doDraw(ready, state.dealer);
}

function doDraw(state: GameState, playerId: number): GameState {
  if (state.phase !== 'toDraw' || state.currentPlayer !== playerId) {
    throw new Error(`Illegal draw by ${playerId} in phase ${state.phase}`);
  }
  const { tile, state: s2 } = drawFromWall(state);
  if (tile === null) {
    // Wall exhausted: exhaustive draw (荒牌).
    return endHandDraw(state);
  }
  let s = withPlayer(s2, playerId, (p) => ({
    ...p,
    hand: [...p.hand, tile].sort(compareTiles),
  }));
  s = autoReplaceFlowers(s, playerId);
  return { ...s, phase: 'toDiscard', drewReplacement: false, turn: s.turn + 1 };
}

function doDiscard(state: GameState, playerId: number, tileId: number): GameState {
  if (state.phase !== 'toDiscard' || state.currentPlayer !== playerId) {
    throw new Error(`Illegal discard by ${playerId} in phase ${state.phase}`);
  }
  const p = state.players[playerId]!;
  const tile = p.hand.find((t) => t.id === tileId);
  if (!tile) throw new Error(`Player ${playerId} has no tile ${tileId} to discard`);

  const s = withPlayer(state, playerId, (pp) => ({
    ...pp,
    hand: pp.hand.filter((t) => t.id !== tileId),
    discards: [...pp.discards, tile],
  }));

  return {
    ...s,
    phase: 'awaitingClaims',
    lastDiscard: { tile, playerId },
    pendingClaims: [],
    turn: s.turn + 1,
  };
}

function registerClaim(state: GameState, claim: PendingClaim): GameState {
  if (state.phase !== 'awaitingClaims') {
    throw new Error('No discard to claim');
  }
  // Replace any prior claim from the same player.
  const others = state.pendingClaims.filter((c) => c.playerId !== claim.playerId);
  return { ...state, pendingClaims: [...others, claim] };
}

function registerPass(state: GameState, playerId: number): GameState {
  if (state.phase !== 'awaitingClaims') return state;
  const others = state.pendingClaims.filter((c) => c.playerId !== playerId);
  // We don't store passes explicitly; absence of a claim == pass at resolution.
  return { ...state, pendingClaims: others };
}

/**
 * Resolve the claim window: apply the highest-priority claim, or advance to the
 * next player's draw if all passed.
 */
function doResolveClaims(state: GameState): GameState {
  if (state.phase !== 'awaitingClaims' || !state.lastDiscard) {
    throw new Error('Nothing to resolve');
  }
  const winner = resolveClaims(state);
  const discarder = state.currentPlayer;
  const discard = state.lastDiscard.tile;

  if (!winner) {
    // Everyone passed: next seat draws.
    const next = seatToLeftOf(discarder);
    return {
      ...state,
      phase: 'toDraw',
      currentPlayer: next,
      lastDiscard: null,
      pendingClaims: [],
    };
  }

  if (winner.type === 'win') {
    return doDeclareWin(state, winner.playerId, false);
  }

  // Remove the discarded tile from discarder's river, give it to claimer.
  let s = withPlayer(state, discarder, (p) => ({
    ...p,
    discards: p.discards.filter((t) => t.id !== discard.id),
  }));

  const claimer = winner.playerId;
  if (winner.type === 'pung') {
    s = meldFromHand(s, claimer, discard, 'pung', discarder);
    return { ...s, phase: 'toDiscard', currentPlayer: claimer, lastDiscard: null, pendingClaims: [] };
  }
  if (winner.type === 'kong') {
    s = meldFromHand(s, claimer, discard, 'kong', discarder);
    // After an exposed kong, draw a replacement then discard.
    s = drawReplacementAfterKong(s, claimer);
    return { ...s, currentPlayer: claimer, lastDiscard: null, pendingClaims: [] };
  }
  // Chow.
  s = meldChow(s, claimer, discard, winner.chowTiles!, discarder);
  return { ...s, phase: 'toDiscard', currentPlayer: claimer, lastDiscard: null, pendingClaims: [] };
}

function meldFromHand(
  state: GameState,
  playerId: number,
  claimed: Tile,
  type: 'pung' | 'kong',
  fromSeat: number,
): GameState {
  const p = state.players[playerId]!;
  const need = type === 'pung' ? 2 : 3;
  const matching = p.hand.filter((t) => t.kindId === claimed.kindId).slice(0, need);
  if (matching.length < need) throw new Error('Not enough tiles to claim');
  const ids = new Set(matching.map((t) => t.id));
  const meld: Meld = {
    type,
    tiles: [...matching, claimed],
    concealed: false,
    claimedFrom: fromSeat,
    ...(type === 'kong' ? { kongKind: 'exposed' as KongKind } : {}),
  };
  return withPlayer(state, playerId, (pp) => ({
    ...pp,
    hand: pp.hand.filter((t) => !ids.has(t.id)),
    melds: [...pp.melds, meld],
  }));
}

function meldChow(
  state: GameState,
  playerId: number,
  claimed: Tile,
  chowTiles: readonly [number, number],
  fromSeat: number,
): GameState {
  const p = state.players[playerId]!;
  const a = p.hand.find((t) => t.id === chowTiles[0]);
  const b = p.hand.find((t) => t.id === chowTiles[1]);
  if (!a || !b) throw new Error('Chow tiles not in hand');
  const meld: Meld = {
    type: 'chow',
    tiles: [a, b, claimed],
    concealed: false,
    claimedFrom: fromSeat,
  };
  return withPlayer(state, playerId, (pp) => ({
    ...pp,
    hand: pp.hand.filter((t) => t.id !== a.id && t.id !== b.id),
    melds: [...pp.melds, meld],
  }));
}

function doDeclareKong(
  state: GameState,
  playerId: number,
  tileIds: readonly number[],
  kind: KongKind,
): GameState {
  if (state.phase !== 'toDiscard' || state.currentPlayer !== playerId) {
    throw new Error('Kong can only be declared on your turn after drawing');
  }
  const p = state.players[playerId]!;

  if (kind === 'concealed') {
    const tiles = tileIds
      .map((id) => p.hand.find((t) => t.id === id))
      .filter((t): t is Tile => !!t);
    if (tiles.length !== 4) throw new Error('Concealed kong needs 4 tiles');
    const ids = new Set(tileIds);
    const meld: Meld = { type: 'kong', tiles, concealed: true, kongKind: 'concealed' };
    let s = withPlayer(state, playerId, (pp) => ({
      ...pp,
      hand: pp.hand.filter((t) => !ids.has(t.id)),
      melds: [...pp.melds, meld],
    }));
    s = drawReplacementAfterKong(s, playerId);
    return s;
  }

  // Added kong: upgrade an existing exposed pung with one hand tile.
  const addId = tileIds[0]!;
  const addTile = p.hand.find((t) => t.id === addId);
  if (!addTile) throw new Error('Added-kong tile not in hand');
  const pungIdx = p.melds.findIndex(
    (m) => m.type === 'pung' && !m.concealed && m.tiles[0]!.kindId === addTile.kindId,
  );
  if (pungIdx === -1) throw new Error('No matching exposed pung to add to');
  let s = withPlayer(state, playerId, (pp) => {
    const melds = pp.melds.map((m, i) =>
      i === pungIdx
        ? ({ ...m, type: 'kong', tiles: [...m.tiles, addTile], kongKind: 'added' } as Meld)
        : m,
    );
    return { ...pp, hand: pp.hand.filter((t) => t.id !== addId), melds };
  });
  s = drawReplacementAfterKong(s, playerId);
  return s;
}

/** After any kong, draw a replacement from the dead wall; remain in toDiscard. */
function drawReplacementAfterKong(state: GameState, playerId: number): GameState {
  const { tile, state: s2 } = drawFromDeadWall(state);
  let s = withPlayer(s2, playerId, (p) => ({
    ...p,
    hand: [...p.hand, tile].sort(compareTiles),
  }));
  s = autoReplaceFlowers(s, playerId);
  return { ...s, phase: 'toDiscard', currentPlayer: playerId, drewReplacement: true };
}

function doDeclareWin(state: GameState, playerId: number, selfDraw: boolean): GameState {
  const me = state.players[playerId]!;
  let concealedForCheck: readonly Tile[];
  let winningTile: Tile;
  let discarderId: number | undefined;

  if (selfDraw) {
    concealedForCheck = me.hand;
    // Winning tile = last drawn (best-effort: last in sorted hand isn't reliable;
    // we use the just-drawn marker via drewReplacement context is not stored per-tile.
    // For scoring context we approximate winningTile as any; detectors don't need identity.
    winningTile = me.hand[me.hand.length - 1]!;
  } else {
    if (!state.lastDiscard) throw new Error('No discard to win on');
    winningTile = state.lastDiscard.tile;
    discarderId = state.lastDiscard.playerId;
    concealedForCheck = [...me.hand, winningTile];
  }

  if (!isWinningHand(concealedForCheck, me.melds)) {
    throw new Error('Declared win is not a winning hand');
  }

  const concealedHand = me.melds.every((m) => m.concealed);
  const ctx: ScoreContext = {
    variant: state.variant,
    seatWind: me.seatWind,
    roundWind: state.roundWind,
    selfDraw,
    concealedHand,
    winningTile,
    isLastTile: state.wall.length === 0,
    isKongReplacement: selfDraw && state.drewReplacement,
    isRobbingKong: false,
    flowerCount: me.flowers.length,
    isDealer: playerId === state.dealer,
  };

  const score = scoreHand(concealedForCheck, me.melds, ctx);
  const result: HandResult = {
    winnerId: playerId,
    variant: state.variant,
    ...(score ? { score } : {}),
    selfDraw,
    ...(discarderId !== undefined ? { discarderId } : {}),
  };

  return {
    ...state,
    phase: 'handOver',
    result,
    lastDiscard: null,
    pendingClaims: [],
  };
}

function endHandDraw(state: GameState): GameState {
  const result: HandResult = { winnerId: null, variant: state.variant };
  return { ...state, phase: 'handOver', result };
}
