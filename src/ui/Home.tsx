/**
 * Landing / home view. A calm parlour invitation with a real tile motif, and
 * two clear paths: play a hand, or learn the rules. Variant choice is surfaced
 * here and carries into Play and Learn.
 */
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('ui');
  const features: Array<[string, string]> = [
    [t('home.features.playTitle'), t('home.features.playBody')],
    [t('home.features.scoringTitle'), t('home.features.scoringBody')],
    [t('home.features.rulesetsTitle'), t('home.features.rulesetsBody')],
  ];

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
        <div>
          <p className="label-eyebrow">{t('home.eyebrow')}</p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] text-bone-50 sm:text-6xl">
            {t('home.title')}
          </h1>
          <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-bone-200/85">
            {t('home.intro')}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn-primary min-h-[44px]"
              onClick={() => onNavigate('tutorial')}
            >
              {t('home.tutorialCta')}
            </button>
            <button
              type="button"
              className="btn-ghost min-h-[44px]"
              onClick={() => onNavigate('play')}
            >
              {t('home.playCta')}
            </button>
            <button
              type="button"
              className="btn-ghost min-h-[44px]"
              onClick={() => onNavigate('learn')}
            >
              {t('home.learnCta')}
            </button>
          </div>
          <p className="mt-3 max-w-[48ch] text-sm text-bone-300/60">
            {t('home.tutorialSub')}
          </p>

          <div className="mt-8">
            <div className="mb-2 text-sm text-bone-300/60">{t('home.chooseRuleset')}</div>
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
                  {v === 'hk' ? t('variant.hkBadge') : t('variant.mcrBadge')}
                </button>
              ))}
            </div>
            <p className="mt-2 max-w-[48ch] text-xs text-bone-300/50">
              {variant === 'hk' ? t('home.hkBlurb') : t('home.mcrBlurb')}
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
            {t('home.handCaption')}
          </p>
        </div>
      </div>

      {/* Three quiet feature rows, grouped by a divider, not cards. */}
      <div className="mt-16 grid gap-px overflow-hidden rounded-2xl bg-bone-300/10 sm:grid-cols-3">
        {features.map(([h, d]) => (
          <div key={h} className="bg-felt-800/60 p-6">
            <h3 className="font-display text-xl text-bone-50">{h}</h3>
            <p className="mt-2 text-sm leading-relaxed text-bone-200/80">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
