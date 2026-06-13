/**
 * App shell. Simple view-state routing (no router dependency) across four views:
 * Home / Play / Learn / About. The chosen variant is held here and shared by all
 * views; the Table remounts on variant change so a fresh hand is dealt.
 *
 * All game logic lives in the framework-free engine (src/engine) and the
 * useGameController hook; this file is composition only.
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Variant } from './engine';
import { NavBar } from './ui/NavBar';
import { Home } from './ui/Home';
import { Table } from './ui/table/Table';
import { Learn } from './ui/learn/Learn';
import { About } from './ui/About';
import { Tutorial } from './ui/tutorial/Tutorial';

export type View = 'home' | 'play' | 'learn' | 'tutorial' | 'about';

function App() {
  const { t } = useTranslation('ui');
  const [view, setView] = useState<View>('home');
  const [variant, setVariant] = useState<Variant>('hk');

  // The interactive tutorial is an immersive, full-screen takeover (its own
  // overlay + exit affordances), so it renders without the app chrome.
  if (view === 'tutorial') {
    return (
      <Tutorial
        variant={variant}
        onExit={() => setView('home')}
        onGoToPlay={() => setView('play')}
      />
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <NavBar view={view} onNavigate={setView} variant={variant} />

      <main className="flex-1">
        {view === 'home' && (
          <Home
            variant={variant}
            onChangeVariant={setVariant}
            onNavigate={setView}
          />
        )}
        {view === 'play' && (
          // key on variant so a clean hand is dealt when the ruleset changes.
          <Table key={variant} variant={variant} onChangeVariant={setVariant} />
        )}
        {view === 'learn' && (
          <Learn
            variant={variant}
            onChangeVariant={setVariant}
            onStartTutorial={() => setView('tutorial')}
          />
        )}
        {view === 'about' && <About />}
      </main>

      <footer className="border-t border-bone-300/10 px-6 py-5 text-center text-xs text-bone-300/50">
        {t('footer.credit')}
      </footer>
    </div>
  );
}

export default App;
