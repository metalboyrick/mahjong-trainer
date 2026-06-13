/**
 * Tutorial — the interactive, hands-on coachmark walkthrough. It runs a scripted
 * HK hand on the real engine and gates input so the learner performs each real
 * action (discard, claim, draw, win) with a spotlight + tooltip guiding them.
 *
 * Completion is remembered in localStorage; the tour is skippable and
 * restartable. Localized via the `coach` namespace (en/id/zh, key-parity kept).
 */
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { Variant } from '../../engine';
import { useTutorialGame } from './useTutorialGame';
import { TutorialTable } from './TutorialTable';
import { Coachmark } from './Coachmark';
import { STEP_CONFIG, TUTORIAL_DONE_KEY } from './steps';

export function Tutorial({
  variant,
  onExit,
  onGoToPlay,
}: {
  variant: Variant;
  onExit: () => void;
  onGoToPlay: () => void;
}) {
  const { t } = useTranslation(['coach']);
  const ctrl = useTutorialGame(variant);
  const cfg = STEP_CONFIG[ctrl.step];

  // Mark complete the moment the learner reaches the celebration step.
  useEffect(() => {
    if (ctrl.step === 'done') {
      try {
        localStorage.setItem(TUTORIAL_DONE_KEY, '1');
      } catch {
        /* ignore quota / privacy-mode errors */
      }
    }
  }, [ctrl.step]);

  const isDone = ctrl.step === 'done';

  const progressLabel = t('progress', {
    current: Math.min(ctrl.stepIndex + 1, ctrl.totalSteps - 1),
    total: ctrl.totalSteps - 1, // 'done' is a celebration, not a numbered step
  });

  const nudgeText = ctrl.nudge ? t(`nudge.${ctrl.nudge}`) : null;

  return (
    <div className="relative min-h-[100dvh] pt-4">
      {/* The real, scripted table the coachmark points at. */}
      <div className="pb-[40vh]">
        <header className="mx-auto mb-3 w-full max-w-[760px] px-3">
          <p className="label-eyebrow">{t('eyebrow')}</p>
          <h1 className="mt-1 font-display text-2xl text-bone-50 sm:text-3xl">{t('title')}</h1>
        </header>
        <TutorialTable
          game={ctrl.game}
          step={ctrl.step}
          claimOptions={ctrl.claimWindow.options}
          isTargetTile={ctrl.isTargetTile}
          onDiscard={ctrl.onDiscard}
          onAction={ctrl.onAction}
          onClaim={ctrl.chooseClaim}
          onPass={ctrl.passClaim}
        />
      </div>

      {/* The coachmark overlay (its own celebration card on the final step). */}
      {!isDone ? (
        <Coachmark
          targetSelector={cfg.target}
          title={t(`steps.${cfg.key}.title`)}
          body={t(`steps.${cfg.key}.body`)}
          primaryLabel={cfg.hasNext ? t('next') : null}
          onPrimary={ctrl.next}
          progressLabel={progressLabel}
          stepIndex={ctrl.stepIndex}
          totalSteps={ctrl.totalSteps - 1}
          exitLabel={t('exit')}
          onExit={onExit}
          skipLabel={t('skip')}
          onSkip={onExit}
          nudge={nudgeText}
          watch={`${ctrl.step}:${ctrl.game.turn}:${ctrl.claimWindow.open}`}
          actionHint={cfg.hasHint ? t(`steps.${cfg.key}.hint`) : null}
        />
      ) : (
        <DoneCard
          onPlay={onGoToPlay}
          onReplay={ctrl.restart}
          onExit={onExit}
          title={t('steps.done.title')}
          body={t('steps.done.body')}
          playLabel={t('done.play')}
          replayLabel={t('done.replay')}
          exitLabel={t('done.exit')}
        />
      )}
    </div>
  );
}

function DoneCard({
  onPlay,
  onReplay,
  onExit,
  title,
  body,
  playLabel,
  replayLabel,
  exitLabel,
}: {
  onPlay: () => void;
  onReplay: () => void;
  onExit: () => void;
  title: string;
  body: string;
  playLabel: string;
  replayLabel: string;
  exitLabel: string;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-lacquer-900/70 px-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="done-title"
        className="panel w-[min(92vw,420px)] animate-pop-in p-6 text-center"
      >
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-brass-500/20 text-2xl">
          🎉
        </div>
        <h2 id="done-title" className="font-display text-2xl text-bone-50">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-bone-200/85">{body}</p>
        <div className="mt-5 flex flex-col gap-2">
          <button type="button" className="btn-primary min-h-[44px]" onClick={onPlay}>
            {playLabel}
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost min-h-[44px] flex-1 text-sm" onClick={onReplay}>
              {replayLabel}
            </button>
            <button type="button" className="btn-ghost min-h-[44px] flex-1 text-sm" onClick={onExit}>
              {exitLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Whether the learner has finished the tutorial before (for CTA emphasis). */
export function tutorialCompleted(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_DONE_KEY) === '1';
  } catch {
    return false;
  }
}
