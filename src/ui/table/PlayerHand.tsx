/**
 * The human's concealed hand (seat 0). Tiles are sorted by the engine already.
 * Click a tile to discard it (only enabled when it's the human's discard turn).
 * Kong / self-draw-win actions for the human are surfaced as buttons above.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  legalActions,
  ActionType,
  type GameState,
  type Action,
  type Tile as EngineTile,
} from '../../engine';
import { Tile } from '../tiles/Tile';
import { MeldRow } from './MeldRow';
import { tileName } from '../tiles/tileNames';

export function PlayerHand({
  game,
  onDiscard,
  onAction,
}: {
  game: GameState;
  onDiscard: (tileId: number) => void;
  onAction: (action: Action) => void;
}) {
  const { t } = useTranslation('ui');
  const me = game.players[0]!;
  const myTurn = game.phase === 'toDiscard' && game.currentPlayer === 0;
  const legal = myTurn ? legalActions(game, 0) : [];
  const [selected, setSelected] = useState<number | null>(null);

  // Clear any pending selection whenever the turn / phase changes.
  useEffect(() => {
    setSelected(null);
  }, [game.turn, game.phase, game.currentPlayer]);

  const canDiscard = (id: number) =>
    legal.some((a) => a.type === ActionType.Discard && a.tileId === id);

  const kongActions = legal.filter((a) => a.type === ActionType.DeclareKong);
  const winAction = legal.find((a) => a.type === ActionType.DeclareWin);

  const handleTileClick = (t: EngineTile) => {
    if (!myTurn || !canDiscard(t.id)) return;
    if (selected === t.id) {
      onDiscard(t.id);
      setSelected(null);
    } else {
      setSelected(t.id);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {me.melds.length > 0 && (
        <MeldRow melds={me.melds} size="sm" className="justify-center" />
      )}

      {(kongActions.length > 0 || winAction || me.flowers.length > 0) && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {winAction && (
            <button
              type="button"
              className="btn-primary animate-glow-pulse"
              onClick={() => onAction(winAction)}
            >
              {t('hand.declareWinSelfDraw')}
            </button>
          )}
          {kongActions.map((a, i) => (
            <button
              key={i}
              type="button"
              className="btn-ghost text-sm"
              onClick={() => onAction(a)}
            >
              {a.type === ActionType.DeclareKong && a.kind === 'concealed'
                ? t('hand.declareConcealedKong')
                : t('hand.declareAddedKong')}
            </button>
          ))}
          {me.flowers.length > 0 && (
            <div className="flex items-center gap-1 rounded-full bg-black/20 px-2 py-1">
              <span className="text-[10px] uppercase tracking-wider text-bone-300/50">
                {t('table.flowers')}
              </span>
              {me.flowers.map((f) => (
                <Tile key={f.id} kind={f.kind} size="xs" />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="w-full max-w-full overflow-x-auto pb-1">
        <div
          className="mx-auto flex w-max items-end justify-center gap-1 rounded-2xl bg-black/25 px-3 py-3 shadow-[inset_0_2px_8px_rgba(0,0,0,0.4)] sm:gap-1.5"
          role="group"
          aria-label={t('hand.yourHandAria')}
        >
          {me.hand.map((t) => {
            const playable = canDiscard(t.id);
            return (
              <Tile
                key={t.id}
                kind={t.kind}
                size="lg"
                onClick={myTurn ? () => handleTileClick(t) : undefined}
                disabled={myTurn && !playable}
                dimmed={myTurn && !playable}
                selected={selected === t.id}
              />
            );
          })}
        </div>
      </div>

      <p className="h-5 text-center text-sm text-bone-300/70" aria-live="polite">
        {myTurn
          ? selected !== null
            ? t('hand.clickAgainToDiscard', {
                tile: tileName(me.hand.find((ht) => ht.id === selected)!.kind, t),
              })
            : t('hand.yourTurnPick')
          : ' '}
      </p>
    </div>
  );
}
