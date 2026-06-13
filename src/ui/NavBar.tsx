/**
 * Top navigation. Single-line on desktop, condenses on mobile. Shows the current
 * variant and the active view.
 */
import type { Variant } from '../engine';
import type { View } from '../App';
import { parseKindId } from '../engine';
import { Tile } from './tiles/Tile';

const NAV: Array<{ id: View; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'play', label: 'Play' },
  { id: 'learn', label: 'Learn' },
  { id: 'about', label: 'About' },
];

export function NavBar({
  view,
  onNavigate,
  variant,
}: {
  view: View;
  onNavigate: (v: View) => void;
  variant: Variant;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-bone-300/10 bg-felt-900/85 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5"
          aria-label="Mahjong Trainer home"
        >
          <Tile kind={parseKindId('dr')} size="xs" />
          <span className="font-display text-lg text-bone-50">Mahjong Trainer</span>
        </button>

        <div className="flex items-center gap-1 sm:gap-2">
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onNavigate(n.id)}
              className={[
                'rounded-full px-3 py-1.5 text-sm font-medium transition-colors sm:px-4',
                view === n.id ? 'bg-bone-100/10 text-bone-50' : 'text-bone-300/70 hover:text-bone-100',
              ].join(' ')}
            >
              {n.label}
            </button>
          ))}
          <span className="ml-1 hidden rounded-full border border-brass-600/30 px-3 py-1 text-xs font-medium text-brass-400 sm:inline">
            {variant === 'hk' ? 'Hong Kong' : 'Chinese Official'}
          </span>
        </div>
      </nav>
    </header>
  );
}
