/**
 * Landing / home view. A calm parlour invitation with a real tile motif, and
 * two clear paths: play a hand, or learn the rules. Variant choice is surfaced
 * here and carries into Play and Learn.
 */
import type { Variant } from '../engine';
import { TileStrip } from './tiles/TileStrip';
import type { View } from '../App';

export function Home({
  variant,
  onChangeVariant,
  onNavigate,
}: {
  variant: Variant;
  onChangeVariant: (v: Variant) => void;
  onNavigate: (v: View) => void;
}) {
  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
        <div>
          <p className="label-eyebrow">A quiet table to learn at</p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] text-bone-50 sm:text-6xl">
            Learn mahjong the way it&rsquo;s actually played.
          </h1>
          <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-bone-200/85">
            Sit down with three AI opponents and play a real hand of Hong Kong or Chinese Official
            mahjong — full draw, discard, claim, and scoring — then study the rules and strategy with
            the real tiles in front of you.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary" onClick={() => onNavigate('play')}>
              Play a hand
            </button>
            <button type="button" className="btn-ghost" onClick={() => onNavigate('learn')}>
              Learn the rules
            </button>
          </div>

          <div className="mt-8">
            <div className="mb-2 text-sm text-bone-300/60">Choose your ruleset</div>
            <div className="inline-flex rounded-full border border-bone-300/15 bg-black/20 p-1">
              {(['hk', 'mcr'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onChangeVariant(v)}
                  className={[
                    'rounded-full px-5 py-2 text-sm font-medium transition-colors',
                    variant === v ? 'bg-brass-500 text-lacquer-900' : 'text-bone-300/70 hover:text-bone-100',
                  ].join(' ')}
                >
                  {v === 'hk' ? 'Hong Kong 香港' : 'Chinese Official 国标'}
                </button>
              ))}
            </div>
            <p className="mt-2 max-w-[48ch] text-xs text-bone-300/50">
              {variant === 'hk'
                ? 'Faan scoring, 3-faan minimum, fast social games. Good for first dopamine.'
                : 'The 1998 competition standard. An 8-point minimum and a single, stable point table.'}
            </p>
          </div>
        </div>

        {/* Tile motif card. */}
        <div className="panel relative overflow-hidden p-6 sm:p-8">
          <div className="felt-surface absolute inset-0 -z-10 opacity-60" />
          <div className="space-y-4">
            <TileStrip ids={['d1', 'd2', 'd3']} size="md" className="justify-center" />
            <TileStrip ids={['b6', 'b7', 'b8']} size="md" className="justify-center" />
            <TileStrip ids={['c5', 'c5', 'c5']} size="md" className="justify-center" />
            <TileStrip ids={['we', 'we', 'we']} size="md" className="justify-center" />
            <TileStrip ids={['dg', 'dg']} size="md" className="justify-center" />
          </div>
          <p className="mt-5 text-center text-sm text-bone-300/70">
            A complete hand: two chows, two pungs, and the eyes.
          </p>
        </div>
      </div>

      {/* Three quiet feature rows, grouped by a divider, not cards. */}
      <div className="mt-16 grid gap-px overflow-hidden rounded-2xl bg-bone-300/10 sm:grid-cols-3">
        {[
          ['Play a full hand', 'Draw, discard, claim pung / kong / chow / win, with flowers replaced for you and the wall counting down.'],
          ['Honest scoring', 'At hand end, every pattern that fired is itemised with its faan or points and who pays whom.'],
          ['Both rulesets', 'Switch between Hong Kong and Chinese Official; the tutorial scoring and strategy follow your choice.'],
        ].map(([h, d]) => (
          <div key={h} className="bg-felt-800/60 p-6">
            <h3 className="font-display text-xl text-bone-50">{h}</h3>
            <p className="mt-2 text-sm leading-relaxed text-bone-200/80">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
