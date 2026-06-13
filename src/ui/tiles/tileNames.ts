/**
 * Human-readable names for tile kinds — used for alt text, screen-reader labels,
 * and the learn-mode captions. Pure, no engine mutation; reads the engine's
 * TileKind union only.
 */
import type { TileKind } from '../../engine';

const SUIT_LABEL: Record<string, string> = {
  dots: 'Dots',
  bamboo: 'Bamboo',
  characters: 'Characters',
};
const SUIT_ZH: Record<string, string> = {
  dots: '筒',
  bamboo: '索',
  characters: '萬',
};
const WIND_LABEL: Record<string, string> = {
  east: 'East Wind',
  south: 'South Wind',
  west: 'West Wind',
  north: 'North Wind',
};
const WIND_ZH: Record<string, string> = {
  east: '東',
  south: '南',
  west: '西',
  north: '北',
};
const DRAGON_LABEL: Record<string, string> = {
  red: 'Red Dragon',
  green: 'Green Dragon',
  white: 'White Dragon',
};
const DRAGON_ZH: Record<string, string> = {
  red: '中',
  green: '發',
  white: '白',
};
const FLOWER_LABEL: Record<string, string> = {
  plum: 'Plum (flower)',
  orchid: 'Orchid (flower)',
  chrysanthemum: 'Chrysanthemum (flower)',
  bamboo: 'Bamboo (flower)',
};
const SEASON_LABEL: Record<string, string> = {
  spring: 'Spring (season)',
  summer: 'Summer (season)',
  autumn: 'Autumn (season)',
  winter: 'Winter (season)',
};

/** Full English name, e.g. "3 of Dots", "Red Dragon", "East Wind". */
export function tileName(kind: TileKind): string {
  switch (kind.group) {
    case 'suit':
      return `${kind.rank} of ${SUIT_LABEL[kind.suit]}`;
    case 'wind':
      return WIND_LABEL[kind.wind]!;
    case 'dragon':
      return DRAGON_LABEL[kind.dragon]!;
    case 'flower':
      return FLOWER_LABEL[kind.flower]!;
    case 'season':
      return SEASON_LABEL[kind.season]!;
  }
}

/**
 * A compact text fallback rendered inside the tile body when the SVG image is
 * missing (404). Two short lines: a glyph/number and a suit mark.
 */
export function tileFallbackGlyph(kind: TileKind): { top: string; bottom: string } {
  switch (kind.group) {
    case 'suit':
      return { top: String(kind.rank), bottom: SUIT_ZH[kind.suit]! };
    case 'wind':
      return { top: WIND_ZH[kind.wind]!, bottom: '風' };
    case 'dragon':
      return { top: DRAGON_ZH[kind.dragon]!, bottom: '' };
    case 'flower':
      return { top: '花', bottom: kind.flower[0]!.toUpperCase() };
    case 'season':
      return { top: '季', bottom: kind.season[0]!.toUpperCase() };
  }
}

/** A wind enum to its English label (used for seat/round wind chips). */
export function windLabel(wind: string): string {
  return WIND_LABEL[wind] ?? wind;
}
export function windZh(wind: string): string {
  return WIND_ZH[wind] ?? '';
}
