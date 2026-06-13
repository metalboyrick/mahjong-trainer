/**
 * Top navigation. Single-line on desktop, condenses on mobile. Shows the current
 * variant, the active view, and the persistent language toggle.
 */
import { useTranslation } from 'react-i18next';
import type { Variant } from '../engine';
import type { View } from '../App';
import { parseKindId } from '../engine';
import { Tile } from './tiles/Tile';
import { LanguageToggle } from './LanguageToggle';

const NAV_IDS: View[] = ['home', 'play', 'learn', 'about'];

export function NavBar({
  view,
  onNavigate,
  variant,
}: {
  view: View;
  onNavigate: (v: View) => void;
  variant: Variant;
}) {
  const { t } = useTranslation('ui');
  return (
    <header className="sticky top-0 z-30 border-b border-bone-300/10 bg-felt-900/85 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5"
          aria-label={t('homeAria')}
        >
          <Tile kind={parseKindId('dr')} size="xs" />
          <span className="font-display text-lg text-bone-50">{t('appName')}</span>
        </button>

        <div className="flex items-center gap-1 sm:gap-2">
          {NAV_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={[
                'rounded-full px-3 py-1.5 text-sm font-medium transition-colors sm:px-4',
                view === id ? 'bg-bone-100/10 text-bone-50' : 'text-bone-300/70 hover:text-bone-100',
              ].join(' ')}
            >
              {t(`nav.${id}`)}
            </button>
          ))}
          <span className="ml-1 hidden rounded-full border border-brass-600/30 px-3 py-1 text-xs font-medium text-brass-400 sm:inline">
            {variant === 'hk' ? t('variant.hk') : t('variant.mcr')}
          </span>
          <LanguageToggle className="ml-1" />
        </div>
      </nav>
    </header>
  );
}
