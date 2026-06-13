/**
 * Renders a row of real tiles from a list of kind ids (e.g. ['d3','d4','d5']).
 * Used throughout learn mode to show meld/hand examples with the actual SVGs.
 */
import { parseKindId } from '../../engine';
import { Tile, type TileSize } from './Tile';

export function TileStrip({
  ids,
  size = 'sm',
  gap = 'gap-1',
  highlightIndex,
  className = '',
}: {
  ids: string[];
  size?: TileSize;
  gap?: string;
  highlightIndex?: number;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-end ${gap} ${className}`}>
      {ids.map((id, i) => (
        <Tile
          key={`${id}-${i}`}
          kind={parseKindId(id)}
          size={size}
          highlight={highlightIndex === i}
        />
      ))}
    </div>
  );
}
