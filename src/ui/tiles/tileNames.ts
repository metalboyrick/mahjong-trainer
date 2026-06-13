/**
 * Human-readable, locale-aware names for tile kinds — used for alt text,
 * screen-reader labels, and learn-mode captions. Pure functions that take the
 * i18next translator (`t`, bound to the `ui` namespace) so they localize with
 * the active language. The typographic fallback glyph stays language-neutral
 * (it's a CJK/number mark printed on the tile face).
 */
import type { TFunction } from 'i18next';
import type { TileKind } from '../../engine';

const SUIT_ZH: Record<string, string> = {
  dots: '筒',
  bamboo: '索',
  characters: '萬',
};
const WIND_ZH: Record<string, string> = {
  east: '東',
  south: '南',
  west: '西',
  north: '北',
};
const DRAGON_ZH: Record<string, string> = {
  red: '中',
  green: '發',
  white: '白',
};

/** Full localized name, e.g. "3 of Dots", "Red Dragon", "East Wind". */
export function tileName(kind: TileKind, t: TFunction): string {
  switch (kind.group) {
    case 'suit':
      return t('tile.suit', { rank: kind.rank, suit: t(`suit.${kind.suit}`) });
    case 'wind':
      return t(`wind.${kind.wind}`);
    case 'dragon':
      return t(`dragon.${kind.dragon}`);
    case 'flower':
      return t('tile.flower', { name: t(`flower.${kind.flower}`) });
    case 'season':
      return t('tile.season', { name: t(`season.${kind.season}`) });
  }
}

/**
 * A compact text fallback rendered inside the tile body when the SVG image is
 * missing (404). Two short lines: a glyph/number and a suit mark. Intentionally
 * language-neutral (printed on the physical tile).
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

/** A wind enum to its localized label (used for seat/round wind chips). */
export function windLabel(wind: string, t: TFunction): string {
  return t(`wind.${wind}`, { defaultValue: wind });
}
/** A wind enum to its Chinese single-char mark (language-neutral chip glyph). */
export function windZh(wind: string): string {
  return WIND_ZH[wind] ?? '';
}
