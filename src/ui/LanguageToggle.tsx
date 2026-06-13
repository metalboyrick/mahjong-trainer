/**
 * Persistent language toggle: EN / 中文 / Bahasa Indonesia. Switching is live
 * (react-i18next re-renders the tree; no reload) and the choice is persisted to
 * localStorage by i18next-browser-languagedetector. Also keeps <html lang> in
 * sync for accessibility / correct CJK font fallback.
 */
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../i18n';

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { i18n, t } = useTranslation('ui');
  const current = (i18n.resolvedLanguage ?? i18n.language ?? 'en').split('-')[0] ?? 'en';

  // Keep <html lang> in sync with the active language.
  useEffect(() => {
    document.documentElement.lang = current;
  }, [current]);

  return (
    <div
      className={`inline-flex rounded-full border border-bone-300/15 bg-black/20 p-0.5 ${className}`}
      role="group"
      aria-label={t('language.aria')}
    >
      {SUPPORTED_LANGUAGES.map((lng) => {
        const active = current === lng.code;
        return (
          <button
            key={lng.code}
            type="button"
            onClick={() => i18n.changeLanguage(lng.code)}
            aria-pressed={active}
            title={lng.name}
            className={[
              'rounded-full px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:text-sm',
              active
                ? 'bg-brass-500 text-lacquer-900'
                : 'text-bone-300/70 hover:text-bone-100',
            ].join(' ')}
          >
            {lng.label}
          </button>
        );
      })}
    </div>
  );
}
