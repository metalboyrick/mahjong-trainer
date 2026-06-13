import { describe, it, expect } from 'vitest';
import { parseKindId } from './tiles';
import {
  isChow,
  isPung,
  isKong,
  decomposeStandard,
  countTiles,
} from './melds';
import { hand } from './test-helpers';

const k = parseKindId;

describe('meld predicates', () => {
  it('detects pung', () => {
    expect(isPung(k('d5'), k('d5'), k('d5'))).toBe(true);
    expect(isPung(k('d5'), k('d5'), k('d6'))).toBe(false);
    expect(isPung(k('we'), k('we'), k('we'))).toBe(true);
  });

  it('detects chow (order-independent, same suit)', () => {
    expect(isChow(k('d3'), k('d4'), k('d5'))).toBe(true);
    expect(isChow(k('d5'), k('d3'), k('d4'))).toBe(true);
    expect(isChow(k('d3'), k('d4'), k('d6'))).toBe(false);
    expect(isChow(k('d3'), k('b4'), k('d5'))).toBe(false); // mixed suit
  });

  it('rejects chow on honors', () => {
    expect(isChow(k('we'), k('ws'), k('ww'))).toBe(false);
    expect(isChow(k('dr'), k('dg'), k('dw'))).toBe(false);
  });

  it('detects kong', () => {
    expect(isKong([k('d5'), k('d5'), k('d5'), k('d5')])).toBe(true);
    expect(isKong([k('d5'), k('d5'), k('d5')])).toBe(false);
    expect(isKong([k('d5'), k('d5'), k('d5'), k('d6')])).toBe(false);
  });
});

describe('decomposeStandard', () => {
  it('decomposes a clean 4-melds-1-pair hand', () => {
    // 123d 456d 789d 111b + EE pair => requiredSets=4
    const counts = countTiles(
      hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b1 b1 we we'),
    );
    const groupings = decomposeStandard(counts, 4);
    expect(groupings.length).toBeGreaterThanOrEqual(1);
    const g = groupings[0]!;
    expect(g.melds.length).toBe(4);
    expect(g.pairKindId).toBe('we');
  });

  it('finds multiple decompositions where they exist', () => {
    // 111222333 of dots can be read as three pungs OR three identical chows.
    const counts = countTiles(hand('d1 d1 d1 d2 d2 d2 d3 d3 d3 b5 b5'));
    const groupings = decomposeStandard(counts, 3);
    // Expect at least two structurally different groupings.
    expect(groupings.length).toBeGreaterThanOrEqual(2);
  });

  it('returns none for a non-standard tile count', () => {
    const counts = countTiles(hand('d1 d2 d3'));
    expect(decomposeStandard(counts, 4)).toEqual([]); // wrong total
  });

  it('returns none when tiles cannot form melds+pair', () => {
    const counts = countTiles(hand('d1 d4 d7 b1 b4 b7 c1 c4 c7 we ws ww wn dr'));
    expect(decomposeStandard(counts, 4)).toEqual([]);
  });
});
