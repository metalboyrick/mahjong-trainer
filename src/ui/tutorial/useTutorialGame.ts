/**
 * useTutorialGame — a scripted, gated driver over the SAME framework-free engine
 * the live table uses (`legalActions` / `applyAction`), but deterministic: the
 * AI never "thinks", and the few opponent/system transitions the lesson needs
 * (the scripted ws discard, the winning draw) are injected at exactly the right
 * beat. This keeps every learner on the identical teachable path.
 *
 * It exposes the same shape the table components expect (game + claim window +
 * discard/action dispatchers) plus a `step` cursor and gating helpers so the
 * coachmark layer can allow only the intended action and nudge on anything else.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  legalActions,
  applyAction,
  ActionType,
  parseKindId,
  kindIdOf,
  type GameState,
  type Action,
  type Variant,
  type Tile,
} from '../../engine';
import type { ClaimOption } from '../../game/useGameController';
import {
  buildTutorialScenario,
  withNextDraw,
  PUNG_TILE_KIND,
  WIN_TILE_KIND,
  DUD_DISCARD_KIND,
  SURPLUS_DISCARD_KIND,
  PUNG_DISCARDER_SEAT,
} from './scenario';

/** The ordered lesson steps. Each gates input to exactly one intended action. */
export type StepId =
  | 'hand' // 1. "This is your hand"
  | 'goal' // 2. "The goal" — four sets + a pair
  | 'discardDud' // 3. "Take a turn" — discard the just-drawn dud
  | 'claimPung' // 4a. "Claim a discard" — pung the ws an opponent throws
  | 'discardSurplus' // 4b. discard the surplus to reach a ready hand
  | 'ready' // 5. "You're one away" — recognize tenpai
  | 'declareWin' // 6. "Declare a win" — self-draw the winner
  | 'done'; // celebration

export const STEP_ORDER: StepId[] = [
  'hand',
  'goal',
  'discardDud',
  'claimPung',
  'discardSurplus',
  'ready',
  'declareWin',
  'done',
];

let tileSeq = 0;
function makeTile(kindId: string): Tile {
  const kind = parseKindId(kindId);
  return { id: 800000 + tileSeq++, kindId: kindIdOf(kind), kind };
}

export interface TutorialController {
  game: GameState;
  step: StepId;
  stepIndex: number;
  totalSteps: number;
  claimWindow: { open: boolean; options: ClaimOption[] };
  /** Set when the learner tried a non-intended action; clears on next try. */
  nudge: string | null;
  clearNudge: () => void;
  /** Advance steps that are purely informational (hand, goal, ready, done). */
  next: () => void;
  /** Restart the whole scenario from step 1. */
  restart: () => void;
  // Gated dispatchers (mirror the live table API):
  onDiscard: (tileId: number) => void;
  onAction: (action: Action) => void;
  chooseClaim: (action: Action) => void;
  passClaim: () => void;
  /** True when this tile id is the one the current step wants tapped. */
  isTargetTile: (tileId: number) => boolean;
}

export function useTutorialGame(variant: Variant): TutorialController {
  const scenarioRef = useRef(buildTutorialScenario(variant));
  const [game, setGame] = useState<GameState>(scenarioRef.current.initial);
  const [step, setStep] = useState<StepId>('hand');
  const [nudge, setNudge] = useState<string | null>(null);
  const [claimOptions, setClaimOptions] = useState<ClaimOption[]>([]);

  const gameRef = useRef(game);
  gameRef.current = game;

  const stepIndex = STEP_ORDER.indexOf(step);

  const goTo = useCallback((s: StepId) => {
    setNudge(null);
    setStep(s);
  }, []);

  const restart = useCallback(() => {
    tileSeq = 0;
    scenarioRef.current = buildTutorialScenario(variant);
    setGame(scenarioRef.current.initial);
    setClaimOptions([]);
    setNudge(null);
    setStep('hand');
  }, [variant]);

  // --- The dud-discard target (step 3) ---
  const dudTile = useMemo(
    () => game.players[0]!.hand.find((t) => t.kindId === DUD_DISCARD_KIND) ?? null,
    [game],
  );
  const surplusTile = useMemo(
    () => game.players[0]!.hand.find((t) => t.kindId === SURPLUS_DISCARD_KIND) ?? null,
    [game],
  );

  const isTargetTile = useCallback(
    (tileId: number) => {
      if (step === 'discardDud') return dudTile?.id === tileId;
      if (step === 'discardSurplus') return surplusTile?.id === tileId;
      return false;
    },
    [step, dudTile, surplusTile],
  );

  // After the human discards the dud, script the opponent's ws discard and open
  // the human's pung claim window.
  const openPungWindow = useCallback((afterDiscard: GameState) => {
    const ws = makeTile(PUNG_TILE_KIND);
    const claimState: GameState = {
      ...afterDiscard,
      currentPlayer: PUNG_DISCARDER_SEAT,
      phase: 'awaitingClaims',
      lastDiscard: { tile: ws, playerId: PUNG_DISCARDER_SEAT },
      pendingClaims: [],
      // show the scripted discard in the opponent's river for realism
      players: afterDiscard.players.map((p) =>
        p.id === PUNG_DISCARDER_SEAT ? { ...p, discards: [...p.discards, ws] } : p,
      ),
    };
    const pung = legalActions(claimState, 0).find(
      (a) => a.type === ActionType.Claim && a.claim.type === 'pung',
    );
    setGame(claimState);
    if (pung) {
      setClaimOptions([{ type: 'pung', action: pung }]);
    }
    goTo('claimPung');
  }, [goTo]);

  const onDiscard = useCallback(
    (tileId: number) => {
      const g = gameRef.current;
      if (g.phase !== 'toDiscard' || g.currentPlayer !== 0) return;

      // Gate: only the intended tile advances.
      if (step === 'discardDud' && dudTile && tileId !== dudTile.id) {
        setNudge('discardDud');
        return;
      }
      if (step === 'discardSurplus' && surplusTile && tileId !== surplusTile.id) {
        setNudge('discardSurplus');
        return;
      }
      if (step !== 'discardDud' && step !== 'discardSurplus' && step !== 'declareWin') {
        setNudge('notNow');
        return;
      }

      const act = legalActions(g, 0).find(
        (a) => a.type === ActionType.Discard && a.tileId === tileId,
      );
      if (!act) return;
      const after = applyAction(g, act);

      if (step === 'discardDud') {
        openPungWindow(after);
        return;
      }
      if (step === 'discardSurplus') {
        // Reset to the human's draw turn (skip opponents — scripted) and tee up
        // the winning self-draw.
        const ready: GameState = {
          ...after,
          currentPlayer: 0,
          phase: 'toDraw',
          lastDiscard: null,
          pendingClaims: [],
        };
        setGame(ready);
        goTo('ready');
        return;
      }
    },
    [step, dudTile, surplusTile, openPungWindow, goTo],
  );

  // The "ready" step: drawing the winner is the gated action. We surface it as a
  // single action the coachmark fires when the learner taps the wall/draw CTA.
  const drawWinner = useCallback(() => {
    const g = gameRef.current;
    if (g.phase !== 'toDraw' || g.currentPlayer !== 0) return;
    const withWin = withNextDraw(g, WIN_TILE_KIND);
    const draw = legalActions(withWin, 0).find((a) => a.type === ActionType.Draw);
    if (!draw) return;
    const drawn = applyAction(withWin, draw);
    setGame(drawn);
    goTo('declareWin');
  }, [goTo]);

  const onAction = useCallback(
    (action: Action) => {
      const g = gameRef.current;
      if (action.type === ActionType.Draw) {
        if (step !== 'ready') {
          setNudge('notNow');
          return;
        }
        drawWinner();
        return;
      }
      if (action.type === ActionType.DeclareWin) {
        if (step !== 'declareWin') {
          setNudge('notNow');
          return;
        }
        const legal = legalActions(g, 0).find((a) => a.type === ActionType.DeclareWin);
        if (!legal) return;
        setGame(applyAction(g, legal));
        goTo('done');
        return;
      }
      setNudge('notNow');
    },
    [step, drawWinner, goTo],
  );

  const chooseClaim = useCallback(
    (action: Action) => {
      const g = gameRef.current;
      if (step !== 'claimPung') {
        setNudge('notNow');
        return;
      }
      let s = applyAction(g, action);
      s = applyAction(s, { type: ActionType.ResolveClaims });
      setGame(s);
      setClaimOptions([]);
      goTo('discardSurplus');
    },
    [step, goTo],
  );

  // In the tutorial, passing the pung is the "wrong" move — nudge instead of
  // advancing, so the learner performs the intended claim.
  const passClaim = useCallback(() => {
    setNudge('mustClaim');
  }, []);

  const next = useCallback(() => {
    if (step === 'hand') return goTo('goal');
    if (step === 'goal') return goTo('discardDud');
    if (step === 'ready') {
      // "next" on the ready step performs the draw (the intended action).
      drawWinner();
      return;
    }
    // other steps require a real action; ignore.
  }, [step, goTo, drawWinner]);

  return {
    game,
    step,
    stepIndex,
    totalSteps: STEP_ORDER.length,
    claimWindow: { open: claimOptions.length > 0, options: claimOptions },
    nudge,
    clearNudge: () => setNudge(null),
    next,
    restart,
    onDiscard,
    onAction,
    chooseClaim,
    passClaim,
    isTargetTile,
  };
}
