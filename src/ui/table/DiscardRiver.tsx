/**
 * A player's discard river — laid-flat tiles, most-recent highlighted.
 */
import { useTranslation } from 'react-i18next';
import type { Tile as EngineTile } from '../../engine';
import { Tile } from '../tiles/Tile';

export function DiscardRiver({
  tiles,
  highlightLastId,
  className = '',
}: {
  tiles: readonly EngineTile[];
  highlightLastId?: number | null;
  className?: string;
}) {
  const { t } = useTranslation('ui');
  return (
    <div
      className={`grid grid-flow-row auto-rows-min grid-cols-6 gap-[3px] ${className}`}
      aria-label={t('table.discardPile')}
    >
      {tiles.map((t) => (
        <Tile
          key={t.id}
          kind={t.kind}
          size="xs"
          highlight={highlightLastId === t.id}
        />
      ))}
    </div>
  );
}
