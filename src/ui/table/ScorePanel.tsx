/**
 * End-of-hand result + scoring breakdown, driven entirely by the engine's
 * HandResult / ScoreBreakdown. Shows winner, win type, the patterns that fired
 * (with faan/points), flowers, the minimum-met check, and the payment summary.
 *
 * Pattern names: the engine ships authoritative `name_en` and `name_zh` per
 * pattern. We render `name_zh` for zh, `name_en` for en, and for id we show an
 * Indonesian gloss (scoring namespace, keyed by engine pattern id) alongside the
 * Chinese term, falling back to `name_en` when no gloss exists.
 */
import { Trans, useTranslation } from 'react-i18next';
import type { GameState, ScoredPattern } from '../../engine';
import { Tile } from '../tiles/Tile';

const SEAT_KEYS = ['you', 'right', 'across', 'left'] as const;

export function ScorePanel({
  game,
  onNewHand,
}: {
  game: GameState;
  onNewHand: () => void;
}) {
  const { t, i18n } = useTranslation('ui');
  const lang = (i18n.resolvedLanguage ?? i18n.language ?? 'en').split('-')[0] ?? 'en';
  const r = game.result;
  if (!r) return null;

  const seatName = (id: number) => t(`seat.${SEAT_KEYS[id] ?? 'you'}`);
  const draw = r.winnerId === null;
  const winnerName = draw ? null : seatName(r.winnerId!);
  const score = r.score;
  const unit = score?.unit === 'faan' ? t('score.unit.faan') : t('score.unit.points');
  const variantName = game.variant === 'hk' ? t('variant.hk') : t('variant.mcr');

  /** Localized display for one engine scoring pattern. */
  const patternLabel = (p: ScoredPattern) => {
    if (lang === 'zh') return p.name_zh ?? p.name_en;
    if (lang === 'id') {
      const gloss = i18n.t(`scoring:patterns.${p.id}`, { defaultValue: '' });
      const base = gloss || p.name_en;
      return p.name_zh ? `${base} ${p.name_zh}` : base;
    }
    return p.name_en;
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="panel w-full max-w-lg animate-pop-in p-6 sm:p-8">
        <div className="text-center">
          <p className="label-eyebrow">{t('score.handOverEyebrow', { variant: variantName })}</p>
          <h2 className="mt-2 font-display text-3xl text-bone-50">
            {draw
              ? t('score.exhaustiveDraw')
              : r.winnerId === 0
                ? t('score.win', { seat: winnerName })
                : t('score.wins', { seat: winnerName })}
          </h2>
          {!draw && (
            <p className="mt-1 text-sm text-bone-300/70">
              {r.selfDraw
                ? t('score.selfDrawSub')
                : t('score.wonOffDiscard', { seat: seatName(r.discarderId ?? 0) })}
            </p>
          )}
        </div>

        {draw && (
          <p className="mt-6 text-center text-bone-300/80">{t('score.drawBody')}</p>
        )}

        {!draw && score && (
          <div className="mt-6">
            {/* Winning tiles snapshot. */}
            <div className="mb-5 flex flex-wrap items-end justify-center gap-1.5 rounded-xl bg-black/20 p-3">
              {game.players[r.winnerId!]!.melds.map((m, i) => (
                <div key={`m${i}`} className="flex gap-[2px] rounded bg-black/20 p-1">
                  {m.tiles.map((tile) => (
                    <Tile key={tile.id} kind={tile.kind} size="xs" faceDown={m.concealed && m.type === 'kong'} />
                  ))}
                </div>
              ))}
              {game.players[r.winnerId!]!.hand.map((tile) => (
                <Tile key={tile.id} kind={tile.kind} size="xs" />
              ))}
            </div>

            {/* Patterns. */}
            {score.patterns.filter((p) => p.id !== 'flower_tiles' && p.id !== 'flower_own').length > 0 ? (
              <ul className="divide-y divide-bone-300/10 rounded-xl bg-black/15">
                {score.patterns
                  .filter((p) => p.id !== 'flower_tiles' && p.id !== 'flower_own')
                  .map((p) => (
                    <li key={p.id} className="flex items-center justify-between px-4 py-2 text-sm">
                      <span className="text-bone-100">
                        {patternLabel(p)}
                        {p.count > 1 && (
                          <span className="ml-1 text-bone-300/50">
                            {t('score.patternCount', { count: p.count })}
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-brass-400">
                        {p.subtotal} {unit}
                      </span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-black/15 px-4 py-3 text-center text-sm text-bone-300/70">
                {t('score.noPatterns')}
              </p>
            )}

            {/* Totals. */}
            <dl className="mt-4 space-y-1.5 text-sm">
              <Row label={t('score.handTotal')} value={`${score.handTotal} ${unit}`} />
              {score.flowerTotal > 0 && (
                <Row label={t('score.flowersBonus')} value={`+${score.flowerTotal} ${unit}`} />
              )}
              <Row label={t('score.grandTotal')} value={`${score.grandTotal} ${unit}`} strong />
              <Row
                label={t('score.minimumToWin', { value: score.minimumRequired, unit })}
                value={score.meetsMinimum ? t('score.met') : t('score.notMet')}
                tone={score.meetsMinimum ? 'good' : 'bad'}
              />
            </dl>

            {/* Payment. */}
            <div className="mt-4 rounded-xl border border-brass-600/30 bg-brass-500/5 p-4">
              <p className="label-eyebrow mb-2">{t('score.payment')}</p>
              <div className="space-y-1 text-sm text-bone-100">
                {score.payment.model === 'doubling' ? (
                  r.selfDraw ? (
                    <p>
                      <Trans
                        i18nKey="score.losersPayEach"
                        ns="ui"
                        values={{ amount: score.payment.fromEachOther }}
                        components={[<b className="font-mono text-brass-400" />]}
                      />
                    </p>
                  ) : (
                    <p>
                      <Trans
                        i18nKey="score.discarderPaysAll"
                        ns="ui"
                        values={{ amount: score.payment.fromDiscarder }}
                        components={[<b className="font-mono text-brass-400" />]}
                      />
                    </p>
                  )
                ) : r.selfDraw ? (
                  <p>
                    <Trans
                      i18nKey="score.losersPayEach"
                      ns="ui"
                      values={{ amount: score.payment.fromEachOther }}
                      components={[<b className="font-mono text-brass-400" />]}
                    />
                  </p>
                ) : (
                  <p>
                    <Trans
                      i18nKey="score.discarderAndOthers"
                      ns="ui"
                      values={{
                        discarder: score.payment.fromDiscarder,
                        others: score.payment.fromEachOther,
                      }}
                      components={[
                        <b className="font-mono text-brass-400" />,
                        <b className="font-mono text-brass-400" />,
                      ]}
                    />
                  </p>
                )}
                <p className="text-bone-300/70">
                  <Trans
                    i18nKey="score.winnerCollects"
                    ns="ui"
                    values={{ amount: score.payment.winnerReceives }}
                    components={[<b className="font-mono text-brass-400" />]}
                  />
                  {score.payment.cappedAtLimit && (
                    <span className="ml-1 text-brass-400">{t('score.limitCap')}</span>
                  )}
                  .
                </p>
              </div>
            </div>

            {!score.meetsMinimum && (
              <p className="mt-3 text-xs leading-relaxed text-cinnabar/90">
                {t('score.belowMinimumNote')}
              </p>
            )}
          </div>
        )}

        <div className="mt-7 flex justify-center gap-3">
          <button type="button" className="btn-primary" onClick={onNewHand}>
            {t('score.dealNewHand')}
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: 'good' | 'bad';
}) {
  return (
    <div className="flex items-center justify-between">
      <dt className={strong ? 'font-medium text-bone-50' : 'text-bone-300/80'}>{label}</dt>
      <dd
        className={[
          'font-mono',
          strong ? 'text-base text-bone-50' : '',
          tone === 'good' ? 'text-emerald-400' : tone === 'bad' ? 'text-cinnabar' : 'text-bone-100',
        ].join(' ')}
      >
        {value}
      </dd>
    </div>
  );
}
