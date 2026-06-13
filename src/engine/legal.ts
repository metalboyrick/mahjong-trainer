/**
 * Legal-move enumeration and claim-priority resolution.
 *
 * Two responsibilities:
 *   1. `legalActions(state, playerId)` — every action `playerId` may legally
 *      take right now, given the phase.
 *   2. `resolveClaims(state)` — given the registered claims against the current
 *      discard, pick the winning claim by PRIORITY:
 *          win  >  pung/kong  >  chow
 *      with chow only allowed from the player to the discarder's LEFT
 *      (i.e. the next seat in turn order). Ties among multiple winners are
 *      resolved by seat order after the discarder (head-bump rule simplified:
 *      first eligible winner clockwise wins).
 *
 * Pure functions over GameState.
 */
import {
  type Tile,
  type TileKind,
  kindIdOf,
  parseKindId,
  isSuited,
} from './tiles';
import type {
  GameState,
  Action,
  Player,
  PendingClaim,
} from './types';
import { ActionType } from './types';
import { isWinningHand } from './win';

/** Number of seats. */
const SEATS = 4;

/** The seat to the "left" (next in clockwise turn order) of `seat`. */
export function seatToLeftOf(seat: number): number {
  return (seat + 1) % SEATS;
}

function player(state: GameState, id: number): Player {
  const p = state.players[id];
  if (!p) throw new Error(`No player with id ${id}`);
  return p;
}

/** Count of a kind in a hand. */
function countOf(hand: readonly Tile[], kindId: string): number {
  let n = 0;
  for (const t of hand) if (t.kindId === kindId) n++;
  return n;
}

/**
 * All legal actions for `playerId` in the current state.
 * The frontend/AI should only ever dispatch actions returned here.
 */
export function legalActions(state: GameState, playerId: number): Action[] {
  const actions: Action[] = [];
  const me = player(state, playerId);

  switch (state.phase) {
    case 'toDraw': {
      if (state.currentPlayer !== playerId) break;
      actions.push({ type: ActionType.Draw, playerId });
      // A concealed/added kong can be declared at the start of one's turn too,
      // but we model kong declaration during the toDiscard phase for simplicity.
      break;
    }

    case 'toDiscard': {
      if (state.currentPlayer !== playerId) break;
      // Discard any tile in hand.
      const seenKinds = new Set<string>();
      for (const t of me.hand) {
        if (seenKinds.has(t.kindId)) continue; // one discard option per kind is enough for UI; engine accepts any id
        seenKinds.add(t.kindId);
        actions.push({ type: ActionType.Discard, playerId, tileId: t.id });
      }
      // Actually allow every concrete tile id (frontend may want specific id).
      for (const t of me.hand) {
        if (!actions.some((a) => a.type === ActionType.Discard && a.tileId === t.id)) {
          actions.push({ type: ActionType.Discard, playerId, tileId: t.id });
        }
      }
      // Concealed kong: 4 of a kind in hand.
      for (const kindId of distinctKindIds(me.hand)) {
        if (countOf(me.hand, kindId) === 4) {
          const ids = me.hand.filter((t) => t.kindId === kindId).map((t) => t.id);
          actions.push({ type: ActionType.DeclareKong, playerId, tileIds: ids, kind: 'concealed' });
        }
      }
      // Added kong: a tile in hand matching an existing exposed pung.
      for (const m of me.melds) {
        if (m.type === 'pung' && !m.concealed) {
          const kindId = m.tiles[0]!.kindId;
          const inHand = me.hand.find((t) => t.kindId === kindId);
          if (inHand) {
            actions.push({
              type: ActionType.DeclareKong,
              playerId,
              tileIds: [inHand.id],
              kind: 'added',
            });
          }
        }
      }
      // Self-draw win.
      if (canWinSelfDraw(me)) {
        actions.push({ type: ActionType.DeclareWin, playerId });
      }
      break;
    }

    case 'awaitingClaims': {
      if (state.currentPlayer === playerId) break; // discarder can't claim own tile
      if (!state.lastDiscard) break;
      const discard = state.lastDiscard.tile;

      // Win by discard (ron).
      if (canWinByDiscard(me, discard)) {
        actions.push({
          type: ActionType.Claim,
          claim: { playerId, type: 'win' },
        });
      }
      // Pung: 2+ of the kind in hand.
      if (countOf(me.hand, discard.kindId) >= 2) {
        actions.push({ type: ActionType.Claim, claim: { playerId, type: 'pung' } });
      }
      // Kong (exposed): 3 of the kind in hand.
      if (countOf(me.hand, discard.kindId) >= 3) {
        actions.push({ type: ActionType.Claim, claim: { playerId, type: 'kong' } });
      }
      // Chow: only from the player to the discarder's LEFT.
      if (playerId === seatToLeftOf(state.currentPlayer)) {
        for (const pair of chowCompletions(me.hand, discard.kind)) {
          actions.push({
            type: ActionType.Claim,
            claim: { playerId, type: 'chow', chowTiles: pair },
          });
        }
      }
      // Always allowed to pass.
      actions.push({ type: ActionType.Pass, playerId });
      break;
    }

    case 'dealing':
    case 'handOver':
    case 'gameOver':
      break;
  }

  return actions;
}

function distinctKindIds(hand: readonly Tile[]): string[] {
  return [...new Set(hand.map((t) => t.kindId))];
}

/** Pairs of hand-tile ids that, with `tile`, complete a chow. */
export function chowCompletions(
  hand: readonly Tile[],
  tile: TileKind,
): Array<[number, number]> {
  if (!isSuited(tile)) return [];
  const t = tile as Extract<TileKind, { group: 'suit' }>;
  const out: Array<[number, number]> = [];
  const findFirst = (rank: number): Tile | undefined => {
    if (rank < 1 || rank > 9) return undefined;
    const id = kindIdOf({ group: 'suit', suit: t.suit, rank });
    return hand.find((h) => h.kindId === id);
  };
  // (r-2, r-1) | (r-1, r+1) | (r+1, r+2)
  const combos: Array<[number, number]> = [
    [t.rank - 2, t.rank - 1],
    [t.rank - 1, t.rank + 1],
    [t.rank + 1, t.rank + 2],
  ];
  for (const [a, b] of combos) {
    const ta = findFirst(a);
    const tb = findFirst(b);
    if (ta && tb && ta.id !== tb.id) out.push([ta.id, tb.id]);
  }
  return out;
}

function canWinSelfDraw(me: Player): boolean {
  // Hand currently includes the just-drawn tile.
  return isWinningHand(me.hand, me.melds);
}

function canWinByDiscard(me: Player, discard: Tile): boolean {
  return isWinningHand([...me.hand, discard], me.melds);
}

/**
 * Resolve the registered claims for the current discard by priority.
 * Returns the winning claim, or null if everyone passed.
 *
 * Priority: win > pung/kong > chow. Among multiple win claims, the player
 * closest clockwise to the discarder wins (simplified single-winner rule).
 */
export function resolveClaims(state: GameState): PendingClaim | null {
  const claims = state.pendingClaims;
  if (claims.length === 0) return null;
  const discarder = state.currentPlayer;

  const byDistance = (c: PendingClaim) =>
    (c.playerId - discarder + SEATS) % SEATS;

  const wins = claims.filter((c) => c.type === 'win').sort((a, b) => byDistance(a) - byDistance(b));
  if (wins.length > 0) return wins[0]!;

  const pungKongs = claims
    .filter((c) => c.type === 'pung' || c.type === 'kong')
    .sort((a, b) => byDistance(a) - byDistance(b));
  if (pungKongs.length > 0) {
    // Prefer kong over pung if same player; else nearest.
    const kong = pungKongs.find((c) => c.type === 'kong');
    return kong ?? pungKongs[0]!;
  }

  const chows = claims.filter((c) => c.type === 'chow');
  if (chows.length > 0) return chows[0]!;

  return null;
}

void parseKindId;
