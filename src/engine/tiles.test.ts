import { describe, it, expect } from 'vitest';
import {
  buildFullSet,
  allKinds,
  kindIdOf,
  parseKindId,
  isBonus,
  isHonor,
  isTerminal,
  isTerminalOrHonor,
  compareTiles,
  FULL_SET_SIZE,
  type TileKind,
} from './tiles';

describe('tile set composition', () => {
  it('builds exactly 144 tiles', () => {
    const set = buildFullSet();
    expect(set.length).toBe(FULL_SET_SIZE);
    expect(set.length).toBe(144);
  });

  it('has 42 distinct kinds', () => {
    expect(allKinds().length).toBe(42);
  });

  it('has 4 copies of each suited/honor kind and 1 of each bonus', () => {
    const set = buildFullSet();
    const counts = new Map<string, number>();
    for (const t of set) counts.set(t.kindId, (counts.get(t.kindId) ?? 0) + 1);
    for (const k of allKinds()) {
      const expected = isBonus(k) ? 1 : 4;
      expect(counts.get(kindIdOf(k))).toBe(expected);
    }
  });

  it('has unique instance ids 0..143', () => {
    const set = buildFullSet();
    const ids = new Set(set.map((t) => t.id));
    expect(ids.size).toBe(144);
    expect(Math.min(...ids)).toBe(0);
    expect(Math.max(...ids)).toBe(143);
  });

  it('breaks down by category correctly', () => {
    const kinds = allKinds();
    const suited = kinds.filter((k) => k.group === 'suit');
    const winds = kinds.filter((k) => k.group === 'wind');
    const dragons = kinds.filter((k) => k.group === 'dragon');
    const flowers = kinds.filter((k) => k.group === 'flower');
    const seasons = kinds.filter((k) => k.group === 'season');
    expect(suited.length).toBe(27);
    expect(winds.length).toBe(4);
    expect(dragons.length).toBe(3);
    expect(flowers.length).toBe(4);
    expect(seasons.length).toBe(4);
  });
});

describe('kindId round-trip', () => {
  it('serializes and parses every kind back to itself', () => {
    for (const k of allKinds()) {
      const id = kindIdOf(k);
      const back = parseKindId(id);
      expect(kindIdOf(back)).toBe(id);
    }
  });

  it('disambiguates dots-suit from dragons (d-prefix collision)', () => {
    expect(kindIdOf({ group: 'suit', suit: 'dots', rank: 1 })).toBe('d1');
    expect(kindIdOf({ group: 'dragon', dragon: 'red' })).toBe('dr');
    expect((parseKindId('d1') as TileKind & { group: 'suit' }).rank).toBe(1);
    expect((parseKindId('dr') as TileKind & { group: 'dragon' }).dragon).toBe('red');
  });
});

describe('tile predicates', () => {
  it('classifies honors', () => {
    expect(isHonor({ group: 'wind', wind: 'east' })).toBe(true);
    expect(isHonor({ group: 'dragon', dragon: 'white' })).toBe(true);
    expect(isHonor({ group: 'suit', suit: 'dots', rank: 5 })).toBe(false);
  });

  it('classifies terminals', () => {
    expect(isTerminal({ group: 'suit', suit: 'bamboo', rank: 1 })).toBe(true);
    expect(isTerminal({ group: 'suit', suit: 'bamboo', rank: 9 })).toBe(true);
    expect(isTerminal({ group: 'suit', suit: 'bamboo', rank: 5 })).toBe(false);
    expect(isTerminal({ group: 'wind', wind: 'north' })).toBe(false);
  });

  it('classifies terminal-or-honor', () => {
    expect(isTerminalOrHonor({ group: 'suit', suit: 'dots', rank: 1 })).toBe(true);
    expect(isTerminalOrHonor({ group: 'dragon', dragon: 'green' })).toBe(true);
    expect(isTerminalOrHonor({ group: 'suit', suit: 'dots', rank: 4 })).toBe(false);
  });
});

describe('compareTiles', () => {
  it('orders dots < bamboo < characters < winds < dragons < flowers < seasons', () => {
    const set = buildFullSet();
    const sorted = set.slice().sort(compareTiles);
    expect(sorted[0]!.kind.group).toBe('suit');
    expect(sorted[sorted.length - 1]!.kind.group).toBe('season');
  });
});
