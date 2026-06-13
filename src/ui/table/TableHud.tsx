/**
 * Center-of-table HUD: round wind, wall count, dead-wall indicator, current
 * phase, and whose turn it is. Reads straight from GameState.
 */
import { useTranslation } from 'react-i18next';
import type { GameState } from '../../engine';
import { windLabel, windZh } from '../tiles/tileNames';

const SEAT_KEYS = ['you', 'right', 'across', 'left'] as const;

export function TableHud({ game, aiThinking }: { game: GameState; aiThinking: boolean }) {
  const { t } = useTranslation('ui');
  const wallLeft = game.wall.length;
  const deadLeft = game.deadWall.length;
  const live = game.phase !== 'handOver' && game.phase !== 'gameOver';

  const seatName = t(`seat.${SEAT_KEYS[game.currentPlayer]}`);
  const turnText = !live
    ? t('table.hud.handOver')
    : game.phase === 'awaitingClaims'
      ? t('table.hud.claimWindow')
      : game.currentPlayer === 0
        ? t('table.hud.current', { seat: seatName })
        : t('table.hud.currentAi', { seat: seatName });

  return (
    <div className="grid place-items-center text-center">
      <div className="rounded-2xl bg-black/25 px-6 py-4 ring-1 ring-bone-300/10">
        <div className="flex items-center justify-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brass-500 font-display text-base text-lacquer-900">
            {windZh(game.roundWind)}
          </span>
          <div className="text-left leading-tight">
            <div className="text-[11px] uppercase tracking-wider text-bone-300/50">
              {t('table.hud.roundWind')}
            </div>
            <div className="font-display text-lg text-bone-50">{windLabel(game.roundWind, t)}</div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center gap-6">
          <Stat label={t('table.hud.wall')} value={wallLeft} />
          <Stat label={t('table.hud.deadWall')} value={deadLeft} />
        </div>

        <div className="mt-3 flex items-center justify-center gap-2 text-sm">
          <span className="text-bone-300/60">{t('table.hud.turn')}</span>
          <span className="font-medium text-bone-50">{turnText}</span>
          {aiThinking && (
            <span className="ml-1 flex gap-0.5" aria-label={t('table.hud.aiThinking')}>
              <Dot delay="0ms" />
              <Dot delay="150ms" />
              <Dot delay="300ms" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center">
      <div className="font-mono text-2xl text-bone-50">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-bone-300/50">{label}</div>
    </div>
  );
}

function Dot({ delay }: { delay: string }) {
  return (
    <span
      className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-brass-400"
      style={{ animationDelay: delay }}
    />
  );
}
