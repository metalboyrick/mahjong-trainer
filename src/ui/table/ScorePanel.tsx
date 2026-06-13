/**
 * End-of-hand result + scoring breakdown, driven entirely by the engine's
 * HandResult / ScoreBreakdown. Shows winner, win type, the patterns that fired
 * (with faan/points), flowers, the minimum-met check, and the payment summary.
 */
import type { GameState } from '../../engine';
import { Tile } from '../tiles/Tile';

const SEAT_NAME = ['You', 'Right', 'Across', 'Left'];

export function ScorePanel({
  game,
  onNewHand,
}: {
  game: GameState;
  onNewHand: () => void;
}) {
  const r = game.result;
  if (!r) return null;

  const draw = r.winnerId === null;
  const winnerName = draw ? null : SEAT_NAME[r.winnerId!];
  const score = r.score;
  const unit = score?.unit === 'faan' ? 'faan' : 'pts';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="panel w-full max-w-lg animate-pop-in p-6 sm:p-8">
        <div className="text-center">
          <p className="label-eyebrow">{game.variant === 'hk' ? 'Hong Kong' : 'Chinese Official'} · Hand over</p>
          <h2 className="mt-2 font-display text-3xl text-bone-50">
            {draw
              ? 'Exhaustive draw'
              : `${winnerName} ${r.winnerId === 0 ? 'win' : 'wins'}`}
          </h2>
          {!draw && (
            <p className="mt-1 text-sm text-bone-300/70">
              {r.selfDraw ? 'Self-draw (自摸)' : `Won off ${SEAT_NAME[r.discarderId ?? 0]}'s discard`}
            </p>
          )}
        </div>

        {draw && (
          <p className="mt-6 text-center text-bone-300/80">
            The wall ran out before anyone completed a legal hand. No points change hands.
          </p>
        )}

        {!draw && score && (
          <div className="mt-6">
            {/* Winning tiles snapshot. */}
            <div className="mb-5 flex flex-wrap items-end justify-center gap-1.5 rounded-xl bg-black/20 p-3">
              {game.players[r.winnerId!]!.melds.map((m, i) => (
                <div key={`m${i}`} className="flex gap-[2px] rounded bg-black/20 p-1">
                  {m.tiles.map((t) => (
                    <Tile key={t.id} kind={t.kind} size="xs" faceDown={m.concealed && m.type === 'kong'} />
                  ))}
                </div>
              ))}
              {game.players[r.winnerId!]!.hand.map((t) => (
                <Tile key={t.id} kind={t.kind} size="xs" />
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
                        {p.name_en}
                        {p.name_zh && <span className="ml-2 text-bone-300/50">{p.name_zh}</span>}
                        {p.count > 1 && <span className="ml-1 text-bone-300/50">×{p.count}</span>}
                      </span>
                      <span className="font-mono text-brass-400">
                        {p.subtotal} {unit}
                      </span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-black/15 px-4 py-3 text-center text-sm text-bone-300/70">
                No named patterns scored (a bare/chicken hand).
              </p>
            )}

            {/* Totals. */}
            <dl className="mt-4 space-y-1.5 text-sm">
              <Row label={`Hand total`} value={`${score.handTotal} ${unit}`} />
              {score.flowerTotal > 0 && (
                <Row label="Flowers / bonus" value={`+${score.flowerTotal} ${unit}`} />
              )}
              <Row
                label="Grand total"
                value={`${score.grandTotal} ${unit}`}
                strong
              />
              <Row
                label={`Minimum to win (${score.minimumRequired} ${unit})`}
                value={score.meetsMinimum ? 'Met' : 'NOT met'}
                tone={score.meetsMinimum ? 'good' : 'bad'}
              />
            </dl>

            {/* Payment. */}
            <div className="mt-4 rounded-xl border border-brass-600/30 bg-brass-500/5 p-4">
              <p className="label-eyebrow mb-2">Payment</p>
              <div className="space-y-1 text-sm text-bone-100">
                {score.payment.model === 'doubling' ? (
                  r.selfDraw ? (
                    <p>Each of the 3 losers pays <b className="font-mono text-brass-400">{score.payment.fromEachOther}</b>.</p>
                  ) : (
                    <p>The discarder pays <b className="font-mono text-brass-400">{score.payment.fromDiscarder}</b> (discarder-pays-all).</p>
                  )
                ) : r.selfDraw ? (
                  <p>Each of the 3 losers pays <b className="font-mono text-brass-400">{score.payment.fromEachOther}</b>.</p>
                ) : (
                  <p>
                    Discarder pays <b className="font-mono text-brass-400">{score.payment.fromDiscarder}</b>;
                    the other two pay <b className="font-mono text-brass-400">{score.payment.fromEachOther}</b> each.
                  </p>
                )}
                <p className="text-bone-300/70">
                  Winner collects <b className="font-mono text-brass-400">{score.payment.winnerReceives}</b>
                  {score.payment.cappedAtLimit && <span className="ml-1 text-brass-400">(limit cap applied)</span>}.
                </p>
              </div>
            </div>

            {!score.meetsMinimum && (
              <p className="mt-3 text-xs leading-relaxed text-cinnabar/90">
                Note: this hand is below the variant minimum. The engine still shows the
                breakdown for learning, but at a real table this could not be declared a win.
                The AI does not steer toward the minimum (see About → AI honesty).
              </p>
            )}
          </div>
        )}

        <div className="mt-7 flex justify-center gap-3">
          <button type="button" className="btn-primary" onClick={onNewHand}>
            Deal a new hand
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
