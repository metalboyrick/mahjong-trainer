import { describe, it, expect } from 'vitest';
import { isWinningHand, decomposeWinningHand } from './win';
import { hand } from './test-helpers';
import type { Meld } from './types';
import { tile } from './test-helpers';

describe('isWinningHand — standard shapes', () => {
  it('accepts 4 melds + pair (all concealed)', () => {
    expect(isWinningHand(hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b1 b1 we we'), [])).toBe(true);
  });

  it('accepts a hand that uses declared melds', () => {
    const pung: Meld = {
      type: 'pung',
      tiles: [tile('we'), tile('we'), tile('we')],
      concealed: false,
    };
    // 3 melds + pair concealed (11 tiles) + 1 declared meld = win
    expect(isWinningHand(hand('d1 d2 d3 d4 d5 d6 b7 b8 b9 dr dr'), [pung])).toBe(true);
  });

  it('rejects an incomplete hand', () => {
    expect(isWinningHand(hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b2 b3 we ws'), [])).toBe(false);
  });

  it('rejects 13 tiles (not a complete hand)', () => {
    expect(isWinningHand(hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b1 b1 we'), [])).toBe(false);
  });
});

describe('isWinningHand — special hands', () => {
  it('accepts thirteen orphans (one duplicate)', () => {
    // all 13 terminal/honor kinds + a duplicate of d1
    expect(
      isWinningHand(hand('d1 d9 b1 b9 c1 c9 we ws ww wn dr dg dw d1'), []),
    ).toBe(true);
  });

  it('rejects thirteen orphans missing a kind', () => {
    // two d1, no c9
    expect(
      isWinningHand(hand('d1 d1 d9 b1 b9 c1 we ws ww wn dr dg dw dw'), []),
    ).toBe(false);
  });

  it('accepts seven pairs', () => {
    expect(
      isWinningHand(hand('d1 d1 d3 d3 b5 b5 b7 b7 c2 c2 we we dr dr'), []),
    ).toBe(true);
  });

  it('rejects seven pairs with a triple+single instead of pairs', () => {
    expect(
      isWinningHand(hand('d1 d1 d1 d3 b5 b5 b7 b7 c2 c2 we we dr dr'), []),
    ).toBe(false);
  });

  it('special hands require no prior melds', () => {
    const pung: Meld = {
      type: 'pung',
      tiles: [tile('we'), tile('we'), tile('we')],
      concealed: false,
    };
    // seven-pairs-looking tiles but with a declared meld present => not special
    expect(
      decomposeWinningHand(hand('d1 d1 d3 d3 b5 b5 b7 b7 c2 c2 dr'), [pung]).some(
        (d) => d.special === 'sevenPairs',
      ),
    ).toBe(false);
  });
});

describe('decomposeWinningHand — returns usable structure', () => {
  it('reports melds and pair for a standard win', () => {
    const decomps = decomposeWinningHand(
      hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b1 b1 we we'),
      [],
    );
    expect(decomps.length).toBeGreaterThanOrEqual(1);
    const std = decomps.find((d) => !d.special)!;
    expect(std.melds.length).toBe(4);
    expect(std.pair).not.toBeNull();
  });
});
