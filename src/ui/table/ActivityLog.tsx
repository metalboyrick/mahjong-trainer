/**
 * A quiet activity rail — the last few notable table events (claims, wins).
 * Purely informational; helps a learner follow what the AI just did.
 */
import { useTranslation } from 'react-i18next';

export function ActivityLog({ log }: { log: string[] }) {
  const { t } = useTranslation('ui');
  if (log.length === 0) return null;
  const recent = log.slice(-4).reverse();
  return (
    <div className="mt-4 rounded-xl bg-black/15 px-4 py-2">
      <span className="label-eyebrow">{t('log.title')}</span>
      <ul className="mt-1 space-y-0.5 text-sm text-bone-300/70" aria-live="polite">
        {recent.map((line, i) => (
          <li key={i} className={i === 0 ? 'text-bone-100' : ''}>
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
