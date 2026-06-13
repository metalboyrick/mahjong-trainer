/**
 * TutorialTable — a clean, MOBILE-FIRST rendering of the scripted hand that the
 * coachmark drives. It reuses the live game's primitives (Tile, DiscardRiver,
 * MeldRow, SeatPanel) and the real ClaimBar, but lays them out single-column so
 * the whole flow fits a 360px portrait phone with no horizontal page scroll.
 *
 * `data-coach` attributes mark the exact elements the Coachmark spotlights:
 *   - [data-coach="hand"]         the human hand region
 *   - [data-coach="target-tile"] the specific tile a discard step wants tapped
 *   - [data-coach="claim-bar"]   the inline claim bar
 *   - [data-coach="win-button"]  the self-draw win CTA
 *
 * Touch: every tappable tile uses size "md" (44px wide) so it meets the 44px hit
 * target; the hand scrolls horizontally rather than shrinking tiles below the
 * legible/tappable floor — see TutorialTable comment on sizing.
 */
import { useTranslation } from 'react-i18next';
import {
  legalActions,
  ActionType,
  type GameState,
  type Action,
  type Tile as EngineTile,
} from '../../engine';
import { Tile } from '../tiles/Tile';
import { DiscardRiver } from '../table/DiscardRiver';
import { MeldRow } from '../table/MeldRow';
import { windZh } from '../tiles/tileNames';
import type { StepId } from './useTutorialGame';
import type { ClaimOption } from '../../game/useGameController';

export function TutorialTable({
  game,
  step,
  claimOptions,
  isTargetTile,
  onDiscard,
  onAction,
  onClaim,
  onPass,
}: {
  game: GameState;
  step: StepId;
  claimOptions: ClaimOption[];
  isTargetTile: (id: number) => boolean;
  onDiscard: (id: number) => void;
  onAction: (a: Action) => void;
  onClaim: (a: Action) => void;
  onPass: () => void;
}) {
  const { t } = useTranslation(['coach', 'ui']);
  const me = game.players[0]!;
  const lastId = game.lastDiscard?.tile.id ?? null;

  const myDiscardTurn = game.phase === 'toDiscard' && game.currentPlayer === 0;
  const legal = myDiscardTurn ? legalActions(game, 0) : [];
  const canDiscard = (id: number) =>
    legal.some((a) => a.type === ActionType.Discard && a.tileId === id);
  const winAction = legal.find((a) => a.type === ActionType.DeclareWin);

  const tileTappable = (tile: EngineTile) => {
    // During discard steps every legal discard is tappable (gating happens in the
    // controller, which nudges on the wrong tile). During other steps the hand
    // is inert.
    if (step === 'discardDud' || step === 'discardSurplus') return canDiscard(tile.id);
    return false;
  };

  return (
    <div className="mx-auto w-full max-w-[760px] px-3 pb-4">
      {/* Opponents: condensed single row of three compact chips. */}
      <div className="grid grid-cols-3 gap-2">
        {[game.players[2]!, game.players[3]!, game.players[1]!].map((p, idx) => {
          const seatKey = ['across', 'left', 'right'][idx]!;
          return (
            <div key={p.id} className="rounded-xl bg-black/20 p-2 text-center">
              <div className="flex items-center justify-center gap-1.5">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-bone-100/10 font-display text-xs text-bone-100">
                  {windZh(p.seatWind)}
                </span>
                <span className="text-xs text-bone-300/70">{t(`ui:seat.${seatKey}`)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-center gap-[2px]">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-5 w-[14px] shrink-0 rounded-[2px] bg-gradient-to-b from-felt-600 to-felt-800 ring-1 ring-inset ring-felt-500/40"
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Felt center: the most recent discard + a small river for context. */}
      <div className="table-rim mt-3 rounded-2xl p-1.5">
        <div className="felt-surface rounded-xl p-3">
          <div className="text-center text-[11px] uppercase tracking-wider text-bone-300/40">
            {t('coach:table.discardArea')}
          </div>
          <div className="mt-2 flex min-h-[3rem] items-center justify-center gap-3">
            {game.lastDiscard ? (
              <Tile kind={game.lastDiscard.tile.kind} size="md" highlight />
            ) : (
              <span className="text-xs text-bone-300/40">{t('coach:table.noDiscardYet')}</span>
            )}
          </div>
          {game.players[1]!.discards.length > 0 && (
            <div className="mx-auto mt-3 max-w-[220px]">
              <DiscardRiver tiles={game.players[1]!.discards} highlightLastId={lastId} />
            </div>
          )}
        </div>
      </div>

      {/* The human hand. */}
      <div className="mt-4" data-coach="hand">
        <div className="mb-2 flex items-center justify-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-brass-500 font-display text-xs text-lacquer-900">
            {windZh(me.seatWind)}
          </span>
          <span className="text-sm font-medium text-bone-100">{t('ui:table.yourHand')}</span>
        </div>

        {me.melds.length > 0 && (
          <MeldRow melds={me.melds} size="sm" className="mb-3 justify-center" />
        )}

        {/* Self-draw win CTA (declareWin step). */}
        {winAction && (
          <div className="mb-3 flex justify-center">
            <button
              type="button"
              data-coach="win-button"
              className="btn-primary min-h-[44px] animate-glow-pulse"
              onClick={() => onAction(winAction)}
            >
              {t('ui:hand.declareWinSelfDraw')}
            </button>
          </div>
        )}

        <div className="w-full overflow-x-auto pb-2">
          <div
            className="mx-auto flex w-max items-end justify-center gap-1 rounded-2xl bg-black/25 px-3 py-3 shadow-[inset_0_2px_8px_rgba(0,0,0,0.4)]"
            role="group"
            aria-label={t('ui:hand.yourHandAria')}
          >
            {me.hand.map((tile) => {
              const target = isTargetTile(tile.id);
              const tappable = tileTappable(tile);
              return (
                <span key={tile.id} data-coach={target ? 'target-tile' : undefined}>
                  <Tile
                    kind={tile.kind}
                    size="md"
                    onClick={tappable ? () => onDiscard(tile.id) : undefined}
                    highlight={target}
                  />
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Inline claim bar (reuses the live ClaimBar look, but inline + gated). */}
      {claimOptions.length > 0 && (
        <div data-coach="claim-bar" className="mt-3">
          <div className="panel animate-fade-up p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-bone-300/70">{t('ui:claim.claim')}</span>
                {game.lastDiscard && <Tile kind={game.lastDiscard.tile.kind} size="sm" highlight />}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {claimOptions.map((o, i) => (
                  <button
                    key={`${o.type}-${i}`}
                    type="button"
                    className="btn-primary min-h-[44px] text-sm"
                    onClick={() => onClaim(o.action)}
                  >
                    {t(`ui:claim.${o.type}`)}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn-ghost min-h-[44px] text-sm opacity-80"
                  onClick={onPass}
                >
                  {t('ui:claim.pass')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
