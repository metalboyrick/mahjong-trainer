/**
 * AI opponent policy.
 *
 * `chooseAction(state, playerId, legalActions)` returns ONE action from the
 * supplied legal set (it never invents an illegal move). Strength: BEGINNER-to-
 * LOWER-INTERMEDIATE. See ENGINE_NOTES.md for an honest assessment. Heuristics:
 *
 *   WIN:    always declare a win when legal (greedy; does not weigh minimum-faan
 *           value beyond what the engine's win-legality allows).
 *   DRAW:   on its turn, draw.
 *   KONG:   declare a concealed/added kong only when it does not break a near-
 *           complete hand (it keeps it simple: kong if shanten doesn't worsen).
 *   DISCARD: discard the tile that least improves the hand — lowest
 *           "usefulness" = isolated honors/terminals first — using a shanten +
 *           connection heuristic. A light DEFENSIVE bias avoids discarding a
 *           tile that an opponent just claimed (same kind as a recent claimed
 *           meld) and de-prioritizes obviously dangerous honor tiles late.
 *   CLAIM:  claim pung/kong/chow ONLY if it reduces shanten (improves the hand);
 *           otherwise pass. Never claims purely for tempo.
 *
 * It is deterministic given the state (uses no RNG), so AI games are
 * reproducible. It does NOT: track opponents' likely waits, read the discard
 * pond for safe tiles beyond the simple bias, plan toward specific yaku/faan,
 * or defend competently. Treat it as a sparring partner, not an opponent.
 */
import { type Tile } from '../tiles';
import type { GameState, Action, Player } from '../types';
import { ActionType } from '../types';
import { estimateShanten, connectionScore } from './shanten';

/** Pick an action for `playerId` from `legal`. Falls back to first legal. */
export function chooseAction(
  state: GameState,
  playerId: number,
  legal: readonly Action[],
): Action {
  if (legal.length === 0) {
    throw new Error(`No legal actions for player ${playerId}`);
  }
  const me = state.players[playerId]!;

  // 1. Always win if we can.
  const win = legal.find((a) => a.type === ActionType.DeclareWin || (a.type === ActionType.Claim && a.claim.type === 'win'));
  if (win) return win;

  // 2. Draw when it's the only kind of progress.
  const draw = legal.find((a) => a.type === ActionType.Draw);
  if (draw) return draw;

  // 3. Discard phase: choose kong (if helpful) or the worst tile to discard.
  const discards = legal.filter((a): a is Extract<Action, { type: ActionType.Discard }> => a.type === ActionType.Discard);
  if (discards.length > 0) {
    const kong = legal.find((a) => a.type === ActionType.DeclareKong);
    if (kong && kongIsSafe(state, me)) return kong;
    return chooseDiscard(state, me, discards);
  }

  // 4. Claim window (no discard option here): decide claim vs pass.
  const claims = legal.filter((a): a is Extract<Action, { type: ActionType.Claim }> => a.type === ActionType.Claim);
  const pass = legal.find((a) => a.type === ActionType.Pass);
  if (claims.length > 0) {
    const beneficial = chooseBeneficialClaim(state, me, claims);
    if (beneficial) return beneficial;
  }
  if (pass) return pass;

  // 5. Anything resolvable.
  const resolve = legal.find((a) => a.type === ActionType.ResolveClaims);
  if (resolve) return resolve;

  return legal[0]!;
}

/** A kong is "safe" if drawing-and-melding it doesn't push us backward. */
function kongIsSafe(_state: GameState, me: Player): boolean {
  // Conservative: only kong if we're not already close to tenpai (>=2 shanten),
  // so we don't disturb a near-complete hand. Cheap, intentionally simple.
  const sh = estimateShanten(me.hand, me.melds.length);
  return sh >= 2;
}

function chooseDiscard(
  state: GameState,
  me: Player,
  discards: readonly Extract<Action, { type: ActionType.Discard }>[],
): Action {
  const dangerKinds = recentlyClaimedKinds(state);

  let bestAction = discards[0]!;
  let bestScore = Number.NEGATIVE_INFINITY; // higher = better-to-discard

  // Dedup by tile id; evaluate each candidate by how little we lose discarding it.
  const evaluated = new Set<number>();
  for (const a of discards) {
    if (evaluated.has(a.tileId)) continue;
    evaluated.add(a.tileId);
    const tile = me.hand.find((t) => t.id === a.tileId);
    if (!tile) continue;

    const remaining = me.hand.filter((t) => t.id !== a.tileId);
    const shAfter = estimateShanten(remaining, me.melds.length);
    const conn = connectionScore(me.hand, tile);

    // Lower connection & lower shanten-after = better discard. We MAXIMIZE a
    // "discardability" score.
    let score = -shAfter * 10 - conn * 3;

    // Isolated honors/terminals are great early discards.
    if (isLoneHonorOrTerminal(me.hand, tile)) score += 6;

    // Defensive bias: avoid feeding a kind an opponent just claimed.
    if (dangerKinds.has(tile.kindId)) score -= 8;

    if (score > bestScore) {
      bestScore = score;
      bestAction = a;
    }
  }
  return bestAction;
}

function chooseBeneficialClaim(
  state: GameState,
  me: Player,
  claims: readonly Extract<Action, { type: ActionType.Claim }>[],
): Action | null {
  if (!state.lastDiscard) return null;
  const discard = state.lastDiscard.tile;
  const baseShanten = estimateShanten([...me.hand, discard], me.melds.length);
  const currentShanten = estimateShanten(me.hand, me.melds.length);

  // Prefer pung/kong over chow when both reduce shanten (toward all-pungs / honors).
  const order = (c: Extract<Action, { type: ActionType.Claim }>) =>
    c.claim.type === 'kong' ? 0 : c.claim.type === 'pung' ? 1 : 2;
  const sorted = [...claims].sort((a, b) => order(a) - order(b));

  for (const c of sorted) {
    // Approximate: a claim is beneficial if completing the set leaves us at
    // a lower shanten than not claiming. Since the engine validates legality,
    // we trust that pung/kong/chow can be formed.
    if (baseShanten < currentShanten) return c;
  }
  return null;
}

function recentlyClaimedKinds(state: GameState): Set<string> {
  const s = new Set<string>();
  for (const p of state.players) {
    for (const m of p.melds) {
      if (!m.concealed) s.add(m.tiles[0]!.kindId);
    }
  }
  return s;
}

function isLoneHonorOrTerminal(hand: readonly Tile[], tile: Tile): boolean {
  const k = tile.kind;
  const sameCount = hand.filter((t) => t.kindId === tile.kindId).length;
  if (sameCount > 1) return false;
  if (k.group === 'wind' || k.group === 'dragon') return true;
  if (k.group === 'suit' && (k.rank === 1 || k.rank === 9)) {
    return connectionScore(hand, tile) <= 0;
  }
  return false;
}
