/**
 * Interactive learn / tutorial mode. A progressive, beginner-first walkthrough
 * that renders real tiles throughout and switches content per variant.
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Variant } from '../../engine';
import { LEARN_SECTIONS } from './learnContent';

export function Learn({
  variant,
  onChangeVariant,
  onStartTutorial,
}: {
  variant: Variant;
  onChangeVariant: (v: Variant) => void;
  onStartTutorial?: () => void;
}) {
  const { t } = useTranslation(['tutorial', 'ui']);
  const [activeId, setActiveId] = useState(LEARN_SECTIONS[0]!.id);
  const active = LEARN_SECTIONS.find((s) => s.id === activeId) ?? LEARN_SECTIONS[0]!;
  const activeIndex = LEARN_SECTIONS.findIndex((s) => s.id === active.id);
  const sectionTitle = (id: string) => t(`sections.${id}`);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
      <header className="mb-8">
        <p className="label-eyebrow">{t('header.eyebrow')}</p>
        <h1 className="mt-2 font-display text-4xl text-bone-50 sm:text-5xl">
          {t('header.title')}
        </h1>
        <p className="mt-3 max-w-[60ch] text-bone-200/80">{t('header.intro')}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <VariantToggle variant={variant} onChange={onChangeVariant} />
          {onStartTutorial && (
            <button
              type="button"
              className="btn-primary min-h-[44px] text-sm"
              onClick={onStartTutorial}
            >
              {t('ui:learn.tutorialCta')}
            </button>
          )}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Side nav. */}
        <nav className="lg:sticky lg:top-6 lg:self-start">
          <ol className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {LEARN_SECTIONS.map((s, i) => (
              <li key={s.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveId(s.id)}
                  className={[
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors',
                    s.id === active.id
                      ? 'bg-brass-500/15 text-bone-50 ring-1 ring-brass-500/30'
                      : 'text-bone-300/70 hover:bg-black/20 hover:text-bone-100',
                  ].join(' ')}
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-black/30 font-mono text-xs">
                    {i + 1}
                  </span>
                  <span className="whitespace-nowrap lg:whitespace-normal">{sectionTitle(s.id)}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {/* Content. */}
        <article className="min-w-0">
          <div key={`${active.id}-${variant}`} className="animate-fade-up">
            <h2 className="mb-5 font-display text-3xl text-bone-50">{sectionTitle(active.id)}</h2>
            {active.body(variant)}
          </div>

          {/* Prev / next. */}
          <div className="mt-10 flex items-center justify-between border-t border-bone-300/10 pt-5">
            <button
              type="button"
              className="btn-ghost text-sm disabled:opacity-30"
              disabled={activeIndex === 0}
              onClick={() => setActiveId(LEARN_SECTIONS[activeIndex - 1]!.id)}
            >
              ← {activeIndex > 0 ? sectionTitle(LEARN_SECTIONS[activeIndex - 1]!.id) : t('nav.back')}
            </button>
            <button
              type="button"
              className="btn-primary text-sm disabled:opacity-30"
              disabled={activeIndex === LEARN_SECTIONS.length - 1}
              onClick={() => setActiveId(LEARN_SECTIONS[activeIndex + 1]!.id)}
            >
              {activeIndex < LEARN_SECTIONS.length - 1
                ? sectionTitle(LEARN_SECTIONS[activeIndex + 1]!.id)
                : t('nav.done')}{' '}
              →
            </button>
          </div>
        </article>
      </div>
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
            variant === v ? 'bg-brass-500 text-lacquer-900' : 'text-bone-300/70 hover:text-bone-100',
          ].join(' ')}
        >
          {v === 'hk' ? t('variant.hk') : t('variant.mcr')}
        </button>
      ))}
    </div>
  );
}
