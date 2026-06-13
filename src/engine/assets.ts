/**
 * Tile -> asset filename mapping.
 *
 * Asset set: Wikimedia Commons "MJ*.svg" oblique mahjong tiles by user Cangjie6.
 * License: CC BY-SA 4.0 (attribution + share-alike required). See TILES_LICENSE.md.
 *
 * Wikimedia filename convention:
 *   MJw1-.svg .. MJw9-.svg  characters / 萬
 *   MJs1-.svg .. MJs9-.svg  bamboo / 索
 *   MJt1-.svg .. MJt9-.svg  dots / 筒
 *   MJf1-.svg .. MJf4-.svg  winds  E,S,W,N
 *   MJd1-.svg .. MJd3-.svg  dragons Red(中), Green(發), White(白)
 *   MJh1-.svg .. MJh4-.svg  seasons Spring,Summer,Autumn,Winter
 *   MJh5-.svg .. MJh8-.svg  flowers Plum,Orchid,Chrysanthemum,Bamboo
 *
 * Files are vendored into /public/tiles/ by scripts/fetch-tiles.sh and served
 * at `${ASSET_BASE}<file>`. If the vendored files are absent the mapping still
 * resolves to a path; the UI should show a fallback if the image 404s.
 *
 * VERIFICATION: filenames were verified against Commons file pages on
 * 2026-06-13. The Red/Green/White dragon ordering (MJd1/2/3) and the
 * season-before-flower ordering of the MJh series were the two error-prone
 * points and are asserted by unit tests.
 */
import type { TileKind } from './tiles';

/** Base URL where vendored tile SVGs are served. */
export const ASSET_BASE = '/tiles/';

const WIND_FILE_INDEX: Record<string, number> = {
  east: 1,
  south: 2,
  west: 3,
  north: 4,
};
const DRAGON_FILE_INDEX: Record<string, number> = {
  red: 1,
  green: 2,
  white: 3,
};
const SEASON_FILE_INDEX: Record<string, number> = {
  spring: 1,
  summer: 2,
  autumn: 3,
  winter: 4,
};
// Flowers continue the MJh series after the 4 seasons (MJh5..MJh8).
const FLOWER_FILE_INDEX: Record<string, number> = {
  plum: 5,
  orchid: 6,
  chrysanthemum: 7,
  bamboo: 8,
};

/** Bare SVG filename (e.g. "MJt3-.svg") for a tile kind. */
export function assetFilename(kind: TileKind): string {
  switch (kind.group) {
    case 'suit': {
      const prefix =
        kind.suit === 'characters' ? 'MJw' : kind.suit === 'bamboo' ? 'MJs' : 'MJt';
      return `${prefix}${kind.rank}-.svg`;
    }
    case 'wind':
      return `MJf${WIND_FILE_INDEX[kind.wind]}-.svg`;
    case 'dragon':
      return `MJd${DRAGON_FILE_INDEX[kind.dragon]}-.svg`;
    case 'season':
      return `MJh${SEASON_FILE_INDEX[kind.season]}-.svg`;
    case 'flower':
      return `MJh${FLOWER_FILE_INDEX[kind.flower]}-.svg`;
  }
}

/** Full served path (e.g. "/tiles/MJt3-.svg") for a tile kind. */
export function assetPath(kind: TileKind): string {
  return `${ASSET_BASE}${assetFilename(kind)}`;
}
