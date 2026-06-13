/**
 * The human claim window. Appears when the human has a legal claim on the most
 * recent discard (pung / kong / chow / win). A countdown bar shows the
 * remaining decision time; passing (or letting it elapse) continues play.
 */
import { useTranslation } from 'react-i18next';
import type { Action, GameState } from '../../engine';
import type { ClaimOption } from '../../game/useGameController';
import { Tile } from '../tiles/Tile';

const TYPE_ORDER: Record<string, number> = { win: 0, kong: 1, pung: 2, chow: 3 };

export function ClaimBar({
  game,
  options,
  remaining,
  onClaim,
  onPass,
}: {
  game: GameState;
  options: ClaimOption[];
  remaining: number;
  onClaim: (a: Action) => void;
  onPass: () => void;
}) {
  const { t } = useTranslation('ui');
  if (options.length === 0) return null;
  const discard = game.lastDiscard?.tile;
  const sorted = [...options].sort((a, b) => TYPE_ORDER[a.type]! - TYPE_ORDER[b.type]!);

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-4">
      <div className="panel w-full max-w-2xl animate-fade-up overflow-hidden p-4">
        {/* Countdown. */}
        <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-bone-300/10">
          <div
            className="h-full rounded-full bg-brass-500 transition-[width] duration-75 ease-linear"
            style={{ width: `${Math.round(remaining * 100)}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {discard && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-bone-300/70">{t('claim.claim')}</span>
                <Tile kind={discard.kind} size="sm" highlight />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sorted.map((o, i) => (
              <button
                key={`${o.type}-${i}`}
                type="button"
                className={o.type === 'win' ? 'btn-primary animate-glow-pulse' : 'btn-ghost'}
                onClick={() => onClaim(o.action)}
              >
                {t(`claim.${o.type}`)}
                {o.type === 'chow' && sorted.filter((x) => x.type === 'chow').length > 1
                  ? ` ${i + 1}`
                  : ''}
              </button>
            ))}
            <button type="button" className="btn-ghost text-sm opacity-80" onClick={onPass}>
              {t('claim.pass')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
