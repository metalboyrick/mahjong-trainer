/**
 * An AI opponent's seat panel: name, seat wind, concealed-hand count (face-down
 * tiles), exposed melds, collected flowers, and a turn indicator.
 */
import { useTranslation } from 'react-i18next';
import type { Player } from '../../engine';
import { Tile } from '../tiles/Tile';
import { MeldRow } from './MeldRow';
import { windLabel, windZh } from '../tiles/tileNames';

const SEAT_KEY: Record<number, string> = {
  1: 'right',
  2: 'across',
  3: 'left',
};

export function SeatPanel({
  player,
  isCurrent,
  isDealer,
  orientation = 'horizontal',
}: {
  player: Player;
  isCurrent: boolean;
  isDealer: boolean;
  orientation?: 'horizontal' | 'vertical';
}) {
  const { t } = useTranslation('ui');
  const handCount = player.hand.length;
  // Show face-down tiles compactly (cap the visual count, show a number badge).
  const shown = Math.min(handCount, orientation === 'vertical' ? 9 : 13);

  return (
    <div
      className={[
        'panel p-3 transition-all duration-300',
        isCurrent ? 'ring-1 ring-brass-400/70 shadow-[0_0_24px_-6px_rgba(201,162,76,0.5)]' : '',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={[
              'grid h-7 w-7 place-items-center rounded-full font-display text-sm',
              isCurrent ? 'bg-brass-500 text-lacquer-900' : 'bg-bone-100/10 text-bone-100',
            ].join(' ')}
            title={windLabel(player.seatWind, t)}
          >
            {windZh(player.seatWind)}
          </span>
          <div className="leading-tight">
            <div className="font-medium text-bone-100">{t(`seat.${SEAT_KEY[player.id]}`)}</div>
            <div className="text-[11px] text-bone-300/70">
              {windLabel(player.seatWind, t)}
              {isDealer && <span className="ml-1 text-brass-400">· {t('table.dealer')}</span>}
            </div>
          </div>
        </div>
        {isCurrent && (
          <span className="label-eyebrow animate-pulse !text-brass-400">{t('table.turn')}</span>
        )}
      </div>

      {/* Concealed hand as face-down tiles. */}
      <div className="mt-2 flex items-center gap-[2px]">
        {Array.from({ length: shown }).map((_, i) => (
          <div
            key={i}
            className="h-6 w-[18px] shrink-0 rounded-[3px] bg-gradient-to-b from-felt-600 to-felt-800 ring-1 ring-inset ring-felt-500/40"
          />
        ))}
        <span className="ml-1.5 font-mono text-[11px] text-bone-300/60">{handCount}</span>
      </div>

      {player.melds.length > 0 && <MeldRow melds={player.melds} className="mt-2" />}

      {player.flowers.length > 0 && (
        <div className="mt-2 flex items-center gap-1">
          <span className="text-[10px] uppercase tracking-wider text-bone-300/50">{t('table.flowers')}</span>
          {player.flowers.map((f) => (
            <Tile key={f.id} kind={f.kind} size="xs" />
          ))}
        </div>
      )}
    </div>
  );
}
