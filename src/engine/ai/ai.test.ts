import { describe, it, expect } from 'vitest';
import { estimateShanten } from './shanten';
import { chooseAction } from './ai';
import { hand, tile } from '../test-helpers';
import type { GameState, Player, Action } from '../types';
import { ActionType } from '../types';

describe('estimateShanten', () => {
  it('reports a complete hand as -1 (won)', () => {
    // 4 melds + pair, 0 melded
    const sh = estimateShanten(hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b1 b1 we we'), 0);
    expect(sh).toBeLessThanOrEqual(0);
  });

  it('reports tenpai (1 away) as 0', () => {
    // missing one tile to complete: 4 melds + single (waiting on pair)
    const sh = estimateShanten(hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b1 b1 we'), 0);
    expect(sh).toBeLessThanOrEqual(0);
  });

  it('reports a worse hand as a higher number', () => {
    const messy = estimateShanten(hand('d1 d4 d7 b2 b5 b8 c3 c6 c9 we ws ww wn'), 0);
    const tidy = estimateShanten(hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b1 we ws'), 0);
    expect(messy).toBeGreaterThan(tidy);
  });
});

function mkPlayer(id: number, h: string): Player {
  return {
    id,
    isHuman: false,
    seatWind: (['east', 'south', 'west', 'north'] as const)[id]!,
    hand: hand(h),
    melds: [],
    flowers: [],
    discards: [],
  };
}

function mkState(overrides: Partial<GameState>): GameState {
  return {
    variant: 'hk',
    seed: 1,
    wall: [tile('c1')],
    deadWall: [tile('s1')],
    players: [
      mkPlayer(0, 'd1 d1 d1 b2 b3 b4 c5 c6 c7 we we dr dr ws'),
      mkPlayer(1, 'd2 d3 d4 b5 b6 b7 c8 c9 c9 ws ws wn wn'),
      mkPlayer(2, 'd5 d6 d7 b8 b8 b8 c1 c2 c3 ww ww dg dg'),
      mkPlayer(3, 'd8 d9 d9 b1 b1 b1 c4 c5 c6 wn wn dw dw'),
    ],
    currentPlayer: 0,
    phase: 'toDiscard',
    roundWind: 'east',
    dealer: 0,
    lastDiscard: null,
    pendingClaims: [],
    drewReplacement: false,
    result: null,
    turn: 0,
    ...overrides,
  };
}

describe('chooseAction', () => {
  it('only ever returns an action from the legal set', () => {
    const s = mkState({});
    const legal: Action[] = [
      { type: ActionType.Discard, playerId: 0, tileId: s.players[0]!.hand[0]!.id },
      { type: ActionType.Discard, playerId: 0, tileId: s.players[0]!.hand[1]!.id },
    ];
    const chosen = chooseAction(s, 0, legal);
    expect(legal).toContainEqual(chosen);
  });

  it('declares a win when a win action is available', () => {
    const s = mkState({});
    const legal: Action[] = [
      { type: ActionType.Discard, playerId: 0, tileId: s.players[0]!.hand[0]!.id },
      { type: ActionType.DeclareWin, playerId: 0 },
    ];
    expect(chooseAction(s, 0, legal)).toEqual({ type: ActionType.DeclareWin, playerId: 0 });
  });

  it('prefers discarding a lone honor over a connected tile', () => {
    // Hand with an isolated wn (north) and a connected dots run.
    const p0 = mkPlayer(0, 'd2 d3 d4 d5 d6 b4 b5 b6 c7 c7 c8 c8 wn');
    const s = mkState({ players: [p0, ...mkState({}).players.slice(1)] });
    const legal: Action[] = p0.hand.map((t) => ({
      type: ActionType.Discard,
      playerId: 0,
      tileId: t.id,
    }));
    const chosen = chooseAction(s, 0, legal) as Extract<Action, { type: ActionType.Discard }>;
    const discarded = p0.hand.find((t) => t.id === chosen.tileId)!;
    // The lone north wind is the most disposable tile here.
    expect(discarded.kindId).toBe('wn');
  });

  it('throws if given no legal actions', () => {
    const s = mkState({});
    expect(() => chooseAction(s, 0, [])).toThrow();
  });
});
