import { describe, it, expect } from 'vitest';
import { legalActions, resolveClaims, chowCompletions, seatToLeftOf } from './legal';
import { tile, hand } from './test-helpers';
import type { GameState, Player, PendingClaim } from './types';
import { ActionType } from './types';

function player(id: number, h: string, overrides: Partial<Player> = {}): Player {
  return {
    id,
    isHuman: id === 0,
    seatWind: (['east', 'south', 'west', 'north'] as const)[id]!,
    hand: hand(h),
    melds: [],
    flowers: [],
    discards: [],
    ...overrides,
  };
}

function baseState(overrides: Partial<GameState> = {}): GameState {
  return {
    variant: 'hk',
    seed: 1,
    wall: [tile('c1'), tile('c2')],
    deadWall: [tile('s1')],
    players: [
      player(0, 'd1 d1 d1 b2 b3 b4 c5 c6 c7 we we dr dr'),
      player(1, 'd2 d3 d4 b5 b6 b7 c8 c9 c9 ws ws wn wn'),
      player(2, 'd5 d6 d7 b8 b8 b8 c1 c2 c3 ww ww dg dg'),
      player(3, 'd8 d9 d9 b1 b1 b1 c4 c5 c6 wn wn dw dw'),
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

describe('chowCompletions', () => {
  it('finds all chow shapes around a tile', () => {
    const h = hand('d2 d3 d4 d5 b9');
    const completions = chowCompletions(h, { group: 'suit', suit: 'dots', rank: 4 });
    // d4 can be completed by (d2,d3),(d3,d5),(d5,?-no d6) => 2 valid
    expect(completions.length).toBeGreaterThanOrEqual(2);
  });

  it('returns nothing for honors', () => {
    expect(chowCompletions(hand('we ws'), { group: 'wind', wind: 'east' })).toEqual([]);
  });
});

describe('legalActions — phases', () => {
  it('offers draw only to the current player in toDraw', () => {
    const s = baseState({ phase: 'toDraw' });
    expect(legalActions(s, 0).some((a) => a.type === ActionType.Draw)).toBe(true);
    expect(legalActions(s, 1).some((a) => a.type === ActionType.Draw)).toBe(false);
  });

  it('offers discards to the current player in toDiscard', () => {
    const s = baseState({ phase: 'toDiscard' });
    const discards = legalActions(s, 0).filter((a) => a.type === ActionType.Discard);
    expect(discards.length).toBeGreaterThan(0);
  });

  it('offers concealed kong when holding 4 of a kind', () => {
    const s = baseState({
      phase: 'toDiscard',
      currentPlayer: 0,
      players: [
        player(0, 'd1 d1 d1 d1 b2 b3 b4 c5 c6 c7 we we dr'),
        player(1, 'd2 d3 d4 b5 b6 b7 c8 c9 c9 ws ws wn wn'),
        player(2, 'd5 d6 d7 b8 b8 b8 c1 c2 c3 ww ww dg dg'),
        player(3, 'd8 d9 d9 b1 b1 b1 c4 c5 c6 wn wn dw dw'),
      ],
    });
    const kongs = legalActions(s, 0).filter((a) => a.type === ActionType.DeclareKong);
    expect(kongs.length).toBe(1);
  });
});

describe('legalActions — claims & priority', () => {
  it('allows chow ONLY from the player to the discarder’s left', () => {
    // Discarder = seat 0; left = seat 1. Give seat 1 and seat 2 chow-able tiles.
    const s = baseState({
      phase: 'awaitingClaims',
      currentPlayer: 0,
      lastDiscard: { tile: tile('d3'), playerId: 0 },
      players: [
        player(0, 'b2 b3 b4 c5 c6 c7 we we dr dr ws ww wn'),
        player(1, 'd2 d4 b5 b6 b7 c8 c9 c9 ws ws wn wn dg'), // can chow d3 with d2,d4
        player(2, 'd2 d4 b8 b8 b8 c1 c2 c3 ww ww dg dg dw'), // also could chow but not to the left
        player(3, 'd8 d9 d9 b1 b1 b1 c4 c5 c6 wn wn dw dw'),
      ],
    });
    const seat1Chows = legalActions(s, 1).filter(
      (a) => a.type === ActionType.Claim && a.claim.type === 'chow',
    );
    const seat2Chows = legalActions(s, 2).filter(
      (a) => a.type === ActionType.Claim && a.claim.type === 'chow',
    );
    expect(seat1Chows.length).toBeGreaterThan(0);
    expect(seat2Chows.length).toBe(0);
  });

  it('offers pung to any seat holding a pair of the discard', () => {
    const s = baseState({
      phase: 'awaitingClaims',
      currentPlayer: 0,
      lastDiscard: { tile: tile('ww'), playerId: 0 },
    });
    const seat2 = legalActions(s, 2); // seat 2 holds ww ww
    expect(seat2.some((a) => a.type === ActionType.Claim && a.claim.type === 'pung')).toBe(true);
  });

  it('always allows pass during claims and never lets discarder claim own tile', () => {
    const s = baseState({
      phase: 'awaitingClaims',
      currentPlayer: 0,
      lastDiscard: { tile: tile('ww'), playerId: 0 },
    });
    expect(legalActions(s, 2).some((a) => a.type === ActionType.Pass)).toBe(true);
    expect(legalActions(s, 0).length).toBe(0); // discarder gets nothing
  });
});

describe('resolveClaims — priority', () => {
  const s = baseState({
    phase: 'awaitingClaims',
    currentPlayer: 0,
    lastDiscard: { tile: tile('ww'), playerId: 0 },
  });

  it('win beats pung beats chow', () => {
    const claims: PendingClaim[] = [
      { playerId: 1, type: 'chow', chowTiles: [10001, 10002] },
      { playerId: 2, type: 'pung' },
      { playerId: 3, type: 'win' },
    ];
    const winner = resolveClaims({ ...s, pendingClaims: claims });
    expect(winner?.type).toBe('win');
    expect(winner?.playerId).toBe(3);
  });

  it('pung beats chow when no win', () => {
    const claims: PendingClaim[] = [
      { playerId: 1, type: 'chow', chowTiles: [10001, 10002] },
      { playerId: 2, type: 'pung' },
    ];
    expect(resolveClaims({ ...s, pendingClaims: claims })?.type).toBe('pung');
  });

  it('kong is preferred over a pung claim', () => {
    const claims: PendingClaim[] = [
      { playerId: 1, type: 'pung' },
      { playerId: 2, type: 'kong' },
    ];
    expect(resolveClaims({ ...s, pendingClaims: claims })?.type).toBe('kong');
  });

  it('returns null when everyone passed (no claims)', () => {
    expect(resolveClaims({ ...s, pendingClaims: [] })).toBeNull();
  });
});

describe('seatToLeftOf', () => {
  it('wraps clockwise', () => {
    expect(seatToLeftOf(0)).toBe(1);
    expect(seatToLeftOf(3)).toBe(0);
  });
});
