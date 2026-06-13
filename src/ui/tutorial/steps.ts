/**
 * Lesson-step presentation config: for each StepId, which element to spotlight,
 * the i18n keys for title/body/hint, and whether the step has a "Next"-style
 * primary button (informational steps) or is gated purely on a game action.
 *
 * Selectors target stable data attributes set on the real table components in
 * TutorialTable, so we spotlight the SAME Tile/PlayerHand/ClaimBar the live game
 * uses — never a rebuilt mock.
 */
import type { StepId } from './useTutorialGame';

export interface StepConfig {
  id: StepId;
  /** CSS selector to spotlight, or null for a centered sheet. */
  target: string | null;
  /** i18n key suffix under coach:steps.<key>.{title,body,hint?}. */
  key: string;
  /** Show a primary button that calls controller.next (informational steps). */
  hasNext: boolean;
  /** Show the contextual "do this" action hint. */
  hasHint: boolean;
}

export const STEP_CONFIG: Record<StepId, StepConfig> = {
  hand: {
    id: 'hand',
    target: '[data-coach="hand"]',
    key: 'hand',
    hasNext: true,
    hasHint: false,
  },
  goal: {
    id: 'goal',
    target: '[data-coach="hand"]',
    key: 'goal',
    hasNext: true,
    hasHint: false,
  },
  discardDud: {
    id: 'discardDud',
    target: '[data-coach="target-tile"]',
    key: 'discardDud',
    hasNext: false,
    hasHint: true,
  },
  claimPung: {
    id: 'claimPung',
    target: '[data-coach="claim-bar"]',
    key: 'claimPung',
    hasNext: false,
    hasHint: true,
  },
  discardSurplus: {
    id: 'discardSurplus',
    target: '[data-coach="target-tile"]',
    key: 'discardSurplus',
    hasNext: false,
    hasHint: true,
  },
  ready: {
    id: 'ready',
    target: '[data-coach="hand"]',
    key: 'ready',
    hasNext: true,
    hasHint: false,
  },
  declareWin: {
    id: 'declareWin',
    target: '[data-coach="win-button"]',
    key: 'declareWin',
    hasNext: false,
    hasHint: true,
  },
  done: {
    id: 'done',
    target: null,
    key: 'done',
    hasNext: true,
    hasHint: false,
  },
};

export const TUTORIAL_DONE_KEY = 'mahjong.tutorial.completed';
