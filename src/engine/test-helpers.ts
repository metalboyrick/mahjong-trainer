/**
 * Test helpers (not part of the public API). Build Tile instances from compact
 * kindId strings so tests can express hands concisely, e.g.:
 *   hand('d1 d1 d1 b2 b3 b4 c5 c6 c7 we we we dr dr')
 */
import { type Tile, parseKindId, kindIdOf } from './tiles';

let counter = 0;

/** One tile of a given kindId, with a fresh unique instance id. */
export function tile(kindId: string): Tile {
  const kind = parseKindId(kindId);
  return { id: 10000 + counter++, kindId: kindIdOf(kind), kind };
}

/** Space-separated kindIds -> Tile[]. */
export function hand(spec: string): Tile[] {
  return spec
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => tile(id));
}
