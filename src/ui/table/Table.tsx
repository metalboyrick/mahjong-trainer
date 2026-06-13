/**
 * The mahjong table. Lays out four seats around a green felt surface:
 *   - human (seat 0) at the bottom with the live hand,
 *   - Right (1), Across (2), Left (3) around the top/sides,
 * plus the center HUD, discard rivers, the claim window, and the end-of-hand
 * score panel. All game logic lives in useGameController; this is presentation.
 */
import { useTranslation } from 'react-i18next';
import { useGameController } from '../../game/useGameController';
import type { Variant } from '../../engine';
import { SeatPanel } from './SeatPanel';
import { DiscardRiver } from './DiscardRiver';
import { PlayerHand } from './PlayerHand';
import { TableHud } from './TableHud';
import { ClaimBar } from './ClaimBar';
import { ScorePanel } from './ScorePanel';
import { ActivityLog } from './ActivityLog';
import { windLabel, windZh } from '../tiles/tileNames';

export function Table({
  variant,
  onChangeVariant,
}: {
  variant: Variant;
  onChangeVariant: (v: Variant) => void;
}) {
  const { t } = useTranslation('ui');
  const ctrl = useGameController(variant);
  const { game } = ctrl.state;
  const lastId = game.lastDiscard?.tile.id ?? null;

  const me = game.players[0]!;
  const right = game.players[1]!;
  const across = game.players[2]!;
  const left = game.players[3]!;

  const setVariant = (v: Variant) => {
    onChangeVariant(v);
    ctrl.newGame(v);
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] px-3 pb-40 pt-4 sm:px-6">
      {/* Top control strip. */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <VariantToggle variant={ctrl.variant} onChange={setVariant} />
          <span className="hidden text-sm text-bone-300/60 sm:inline">
            {t('table.seatLine', { wind: windLabel(me.seatWind, t), windZh: windZh(me.seatWind) })}
          </span>
        </div>
        <button type="button" className="btn-ghost text-sm" onClick={() => ctrl.newGame()}>
          {t('table.newHand')}
        </button>
      </div>

      {/* The felt. Desktop: opponents around a center; mobile: stacked. */}
      <div className="table-rim rounded-[28px] p-2 sm:p-3">
        <div className="felt-surface relative rounded-[22px] p-3 sm:p-6">
          {/* Across (top). */}
          <div className="mx-auto max-w-md">
            <SeatPanel player={across} isCurrent={game.currentPlayer === 2} isDealer={game.dealer === 2} />
          </div>

          {/* Middle band: left seat | rivers+HUD | right seat. */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="space-y-3">
              <SeatPanel player={left} isCurrent={game.currentPlayer === 3} isDealer={game.dealer === 3} orientation="vertical" />
              <RiverCard name={t('seat.left')} tiles={left.discards} highlightLastId={lastId} />
            </div>

            <div className="flex flex-col items-center gap-4">
              <TableHud game={game} aiThinking={ctrl.state.aiThinking} />
              <div className="grid w-full grid-cols-2 gap-3">
                <RiverCard name={t('seat.across')} tiles={across.discards} highlightLastId={lastId} />
                <RiverCard name={t('seat.you')} tiles={me.discards} highlightLastId={lastId} />
              </div>
            </div>

            <div className="space-y-3">
              <SeatPanel player={right} isCurrent={game.currentPlayer === 1} isDealer={game.dealer === 1} orientation="vertical" />
              <RiverCard name={t('seat.right')} tiles={right.discards} highlightLastId={lastId} />
            </div>
          </div>

          {/* Human hand. */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brass-500 font-display text-xs text-lacquer-900">
                {windZh(me.seatWind)}
              </span>
              <span className="text-sm font-medium text-bone-100">{t('table.yourHand')}</span>
              {game.dealer === 0 && <span className="text-xs text-brass-400">· {t('table.dealer')}</span>}
            </div>
            <PlayerHand game={game} onDiscard={ctrl.humanDiscard} onAction={ctrl.humanAction} />
          </div>
        </div>
      </div>

      <ActivityLog log={ctrl.state.log} />

      <ClaimBar
        game={game}
        options={ctrl.state.claimWindow.options}
        remaining={ctrl.state.claimWindow.remaining}
        onClaim={ctrl.chooseClaim}
        onPass={ctrl.passClaim}
      />

      {(game.phase === 'handOver' || game.phase === 'gameOver') && (
        <ScorePanel game={game} onNewHand={() => ctrl.newGame()} />
      )}
    </div>
  );
}

function RiverCard({
  name,
  tiles,
  highlightLastId,
}: {
  name: string;
  tiles: readonly import('../../engine').Tile[];
  highlightLastId: number | null;
}) {
  const { t } = useTranslation('ui');
  return (
    <div className="rounded-xl bg-black/15 p-2">
      <div className="mb-1.5 text-[10px] uppercase tracking-wider text-bone-300/40">
        {t('table.river.count', { name, count: tiles.length })}
      </div>
      {tiles.length === 0 ? (
        <div className="grid h-10 place-items-center text-[11px] text-bone-300/30">
          {t('table.river.noDiscards')}
        </div>
      ) : (
        <DiscardRiver tiles={tiles} highlightLastId={highlightLastId} />
      )}
    </div>
  );
}

function VariantToggle({
  variant,
  onChange,
}: {
  variant: Variant;
  onChange: (v: Variant) => void;
}) {
  const { t } = useTranslation('ui');
  return (
    <div className="inline-flex rounded-full border border-bone-300/15 bg-black/20 p-1">
      {(['hk', 'mcr'] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={[
            'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
            variant === v
              ? 'bg-brass-500 text-lacquer-900'
              : 'text-bone-300/70 hover:text-bone-100',
          ].join(' ')}
        >
          {v === 'hk' ? t('variant.hk') : t('variant.mcr')}
        </button>
      ))}
    </div>
  );
}
