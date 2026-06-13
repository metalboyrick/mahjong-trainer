/**
 * Renders a player's exposed/concealed melds as small physical tiles.
 * Concealed kongs show their outer two tiles face-down (convention).
 */
import type { Meld } from '../../engine';
import { Tile, type TileSize } from '../tiles/Tile';

export function MeldRow({
  melds,
  size = 'xs',
  className = '',
}: {
  melds: readonly Meld[];
  size?: TileSize;
  className?: string;
}) {
  if (melds.length === 0) return null;
  return (
    <div className={`flex flex-wrap items-end gap-2 ${className}`}>
      {melds.map((m, i) => (
        <div key={i} className="flex items-end gap-[2px] rounded-md bg-black/15 px-1 py-1">
          {m.tiles.map((t, j) => {
            // Concealed kong: hide the two inner tiles (face-down) per convention.
            const isConcealedKong = m.type === 'kong' && m.concealed;
            const faceDown = isConcealedKong && (j === 1 || j === 2);
            return <Tile key={t.id} kind={t.kind} size={size} faceDown={faceDown} />;
          })}
        </div>
      ))}
    </div>
  );
}
