import { describe, it, expect } from 'vitest';
import { assetFilename, assetPath } from './assets';
import { allKinds } from './tiles';

describe('asset filename mapping (Wikimedia MJ*.svg)', () => {
  it('maps the three suits to MJt/MJs/MJw', () => {
    expect(assetFilename({ group: 'suit', suit: 'dots', rank: 1 })).toBe('MJt1-.svg');
    expect(assetFilename({ group: 'suit', suit: 'bamboo', rank: 9 })).toBe('MJs9-.svg');
    expect(assetFilename({ group: 'suit', suit: 'characters', rank: 5 })).toBe('MJw5-.svg');
  });

  it('maps winds E/S/W/N to MJf1..MJf4', () => {
    expect(assetFilename({ group: 'wind', wind: 'east' })).toBe('MJf1-.svg');
    expect(assetFilename({ group: 'wind', wind: 'south' })).toBe('MJf2-.svg');
    expect(assetFilename({ group: 'wind', wind: 'west' })).toBe('MJf3-.svg');
    expect(assetFilename({ group: 'wind', wind: 'north' })).toBe('MJf4-.svg');
  });

  it('maps dragons Red/Green/White to MJd1/MJd2/MJd3 (error-prone ordering)', () => {
    expect(assetFilename({ group: 'dragon', dragon: 'red' })).toBe('MJd1-.svg');
    expect(assetFilename({ group: 'dragon', dragon: 'green' })).toBe('MJd2-.svg');
    expect(assetFilename({ group: 'dragon', dragon: 'white' })).toBe('MJd3-.svg');
  });

  it('maps seasons to MJh1..MJh4 and flowers to MJh5..MJh8 (shared series)', () => {
    expect(assetFilename({ group: 'season', season: 'spring' })).toBe('MJh1-.svg');
    expect(assetFilename({ group: 'season', season: 'winter' })).toBe('MJh4-.svg');
    expect(assetFilename({ group: 'flower', flower: 'plum' })).toBe('MJh5-.svg');
    expect(assetFilename({ group: 'flower', flower: 'bamboo' })).toBe('MJh8-.svg');
  });

  it('produces a unique filename for every one of the 42 kinds', () => {
    const names = new Set(allKinds().map((k) => assetFilename(k)));
    expect(names.size).toBe(42);
  });

  it('assetPath prefixes the served base', () => {
    expect(assetPath({ group: 'dragon', dragon: 'red' })).toBe('/tiles/MJd1-.svg');
  });
});
