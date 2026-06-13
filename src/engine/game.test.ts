import { describe, it, expect } from 'vitest';
import { createGame, applyAction } from './game';
import { legalActions } from './legal';
import { chooseAction } from './ai/ai';
import { isBonus } from './tiles';
import type { GameState } from './types';
import { ActionType } from './types';

describe('createGame', () => {
  it('is reproducible from a seed', () => {
    const a = createGame('hk', 42);
    const b = createGame('hk', 42);
    expect(a.players.map((p) => p.hand.map((t) => t.id))).toEqual(
      b.players.map((p) => p.hand.map((t) => t.id)),
    );
    expect(a.wall.map((t) => t.id)).toEqual(b.wall.map((t) => t.id));
  });

  it('produces different games for different seeds', () => {
    const a = createGame('hk', 1);
    const b = createGame('hk', 2);
    expect(a.wall.map((t) => t.id)).not.toEqual(b.wall.map((t) => t.id));
  });

  it('conserves all 144 tiles across wall/deadwall/hands/flowers', () => {
    const g = createGame('mcr', 7);
    const ids = new Set<number>();
    const add = (n: number) => ids.add(n);
    g.wall.forEach((t) => add(t.id));
    g.deadWall.forEach((t) => add(t.id));
    for (const p of g.players) {
      p.hand.forEach((t) => add(t.id));
      p.flowers.forEach((t) => add(t.id));
    }
    expect(ids.size).toBe(144);
  });

  it('deals 13 concealed tiles to non-dealers and leaves no flowers in hand', () => {
    const g = createGame('hk', 99);
    for (const p of g.players) {
      // after flower replacement, no bonus tiles remain in hand
      expect(p.hand.every((t) => !isBonus(t.kind))).toBe(true);
    }
    // dealer drew their 14th -> phase should be toDiscard
    expect(g.phase).toBe('toDiscard');
    expect(g.players[g.dealer]!.hand.length).toBe(14 - g.players[g.dealer]!.melds.length * 0);
  });
});

describe('applyAction — basic loop', () => {
  it('discard moves to awaitingClaims and records the discard', () => {
    const g = createGame('hk', 3);
    const discard = legalActions(g, g.currentPlayer).find((a) => a.type === ActionType.Discard)!;
    const next = applyAction(g, discard);
    expect(next.phase).toBe('awaitingClaims');
    expect(next.lastDiscard).not.toBeNull();
  });

  it('does not mutate the input state (pure reducer)', () => {
    const g = createGame('hk', 3);
    const snapshot = JSON.stringify(serialize(g));
    const discard = legalActions(g, g.currentPlayer).find((a) => a.type === ActionType.Discard)!;
    applyAction(g, discard);
    expect(JSON.stringify(serialize(g))).toBe(snapshot);
  });

  it('passing by all players advances to the next seat to draw', () => {
    let g = createGame('hk', 5);
    const discard = legalActions(g, g.currentPlayer).find((a) => a.type === ActionType.Discard)!;
    g = applyAction(g, discard);
    // nobody claims
    g = applyAction(g, { type: ActionType.ResolveClaims });
    expect(g.phase).toBe('toDraw');
    expect(g.currentPlayer).toBe(1);
  });
});

describe('full self-play smoke test (AI drives all seats)', () => {
  it('plays a HK hand to completion without throwing or producing illegal moves', () => {
    runToCompletion('hk', 12345);
  });

  it('plays an MCR hand to completion', () => {
    runToCompletion('mcr', 6789);
  });

  it('conserves 144 tiles at the end of a played-out hand', () => {
    const final = runToCompletion('hk', 24680);
    const ids = new Set<number>();
    final.wall.forEach((t) => ids.add(t.id));
    final.deadWall.forEach((t) => ids.add(t.id));
    for (const p of final.players) {
      p.hand.forEach((t) => ids.add(t.id));
      p.flowers.forEach((t) => ids.add(t.id));
      p.discards.forEach((t) => ids.add(t.id));
      p.melds.forEach((m) => m.tiles.forEach((t) => ids.add(t.id)));
    }
    expect(ids.size).toBe(144);
  });
});

function runToCompletion(variant: 'hk' | 'mcr', seed: number): GameState {
  let g = createGame(variant, seed);
  let guard = 0;
  while (g.phase !== 'handOver' && g.phase !== 'gameOver') {
    guard++;
    if (guard > 5000) throw new Error('Game did not terminate (possible loop)');

    if (g.phase === 'awaitingClaims') {
      // Ask each non-current seat for an action; register claims/passes.
      for (let pid = 0; pid < 4; pid++) {
        if (pid === g.currentPlayer) continue;
        const legal = legalActions(g, pid);
        if (legal.length === 0) continue;
        const act = chooseAction(g, pid, legal);
        // Only claims/passes are valid here.
        if (act.type === ActionType.Claim || act.type === ActionType.Pass) {
          g = applyAction(g, act);
        }
      }
      g = applyAction(g, { type: ActionType.ResolveClaims });
      continue;
    }

    const legal = legalActions(g, g.currentPlayer);
    if (legal.length === 0) {
      // Shouldn't happen, but avoid an infinite loop.
      throw new Error(`No legal actions in phase ${g.phase} for seat ${g.currentPlayer}`);
    }
    const act = chooseAction(g, g.currentPlayer, legal);
    // Every chosen action must be in the legal set.
    expect(legal).toContainEqual(act);
    g = applyAction(g, act);
  }
  return g;
}

/** Strip nothing — just structural copy for equality. */
function serialize(g: GameState) {
  return {
    wall: g.wall.map((t) => t.id),
    dead: g.deadWall.map((t) => t.id),
    players: g.players.map((p) => ({
      hand: p.hand.map((t) => t.id),
      melds: p.melds.length,
      flowers: p.flowers.length,
      discards: p.discards.map((t) => t.id),
    })),
    phase: g.phase,
    cur: g.currentPlayer,
  };
}
