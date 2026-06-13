/**
 * useGameController — drives a single human-vs-AI mahjong hand on top of the
 * framework-free engine. Seat 0 is the human; seats 1-3 are AI.
 *
 * Control flow mirrors the reference self-play driver in
 * src/engine/game.test.ts (`runToCompletion`), but pauses for the human:
 *   - toDraw (human): auto-draw (the only legal move) then wait to discard.
 *   - toDiscard (human): wait for a discard / kong / self-draw-win click.
 *   - awaitingClaims: AI seats decide instantly via chooseAction; the human's
 *     legal claims (if any) open a timed claim window. On the human's choice (or
 *     timeout = pass) we register every seat's decision then resolveClaims.
 *   - AI turns auto-advance on a short timer so the table is readable.
 *
 * Every dispatched action comes from legalActions / chooseAction — we never
 * hand-build an illegal move. The hook is the ONLY place applyAction is called
 * for the live table.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import i18n from '../i18n';
import {
  createGame,
  applyAction,
  legalActions,
  chooseAction,
  ActionType,
  type GameState,
  type Action,
  type Variant,
  type PendingClaim,
} from '../engine';

/** A human-facing claim option surfaced during the claim window. */
export interface ClaimOption {
  readonly type: 'win' | 'pung' | 'kong' | 'chow';
  readonly action: Action; // the exact legal claim action to dispatch
}

export interface ControllerState {
  game: GameState;
  /** True while an AI seat is "thinking" (UI can show a subtle indicator). */
  aiThinking: boolean;
  /** When the human has legal claims on the current discard, these are surfaced. */
  claimWindow: {
    open: boolean;
    options: ClaimOption[];
    /** 0..1 remaining fraction of the decision window, for a countdown bar. */
    remaining: number;
  };
  /** Short log of notable events (claims, wins) for the activity rail. */
  log: string[];
}

type Internal = {
  game: GameState;
  log: string[];
};

const AI_TURN_DELAY = 750; // ms between AI actions — readable, not sluggish
const CLAIM_WINDOW_MS = 5000; // human decision window on a claim

export function useGameController(initialVariant: Variant) {
  const seedRef = useRef<number>(Math.floor(Math.random() * 2 ** 31));
  const [variant, setVariant] = useState<Variant>(initialVariant);

  const [internal, setInternal] = useState<Internal>(() => ({
    game: createGame(initialVariant, seedRef.current),
    log: [],
  }));

  const [aiThinking, setAiThinking] = useState(false);
  const [claimOptions, setClaimOptions] = useState<ClaimOption[]>([]);
  const [claimRemaining, setClaimRemaining] = useState(1);

  // Mutable refs so async timers always read the latest state without stale closures.
  const gameRef = useRef(internal.game);
  gameRef.current = internal.game;
  const logRef = useRef(internal.log);
  logRef.current = internal.log;
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const pushLog = useCallback((msg: string) => {
    const next = [...logRef.current, msg].slice(-40);
    logRef.current = next;
  }, []);

  const commit = useCallback((game: GameState) => {
    gameRef.current = game;
    setInternal({ game, log: logRef.current });
  }, []);

  const newGame = useCallback(
    (v: Variant = variant) => {
      clearTimers();
      setAiThinking(false);
      setClaimOptions([]);
      seedRef.current = Math.floor(Math.random() * 2 ** 31);
      logRef.current = [];
      const g = createGame(v, seedRef.current);
      setVariant(v);
      commit(g);
    },
    [variant, commit],
  );

  // ---- Human action dispatchers (only ever pass legal actions) ----

  const humanDiscard = useCallback(
    (tileId: number) => {
      const g = gameRef.current;
      if (g.phase !== 'toDiscard' || g.currentPlayer !== 0) return;
      const legal = legalActions(g, 0);
      const act = legal.find((a) => a.type === ActionType.Discard && a.tileId === tileId);
      if (!act) return;
      commit(applyAction(g, act));
    },
    [commit],
  );

  const humanAction = useCallback(
    (action: Action) => {
      const g = gameRef.current;
      // Validate it's actually legal for the human right now.
      const legal = legalActions(g, 0);
      const ok = legal.some((a) => JSON.stringify(a) === JSON.stringify(action));
      if (!ok) return;
      if (action.type === ActionType.DeclareWin) pushLog(i18n.t('ui:log.youDeclaredWin'));
      if (action.type === ActionType.DeclareKong) pushLog(i18n.t('ui:log.youDeclaredKong'));
      commit(applyAction(g, action));
    },
    [commit, pushLog],
  );

  // Resolve the claim window once the human has decided (or timed out).
  const resolveClaimWindow = useCallback(
    (humanClaim: Action | null) => {
      clearTimers();
      setClaimOptions([]);
      let g = gameRef.current;
      if (g.phase !== 'awaitingClaims') return;

      // AI seats decide first (order doesn't matter; resolve sorts by priority).
      for (let pid = 1; pid < 4; pid++) {
        if (pid === g.currentPlayer) continue;
        const legal = legalActions(g, pid);
        if (legal.length === 0) continue;
        const act = chooseAction(g, pid, legal);
        if (act.type === ActionType.Claim || act.type === ActionType.Pass) {
          if (act.type === ActionType.Claim) {
            pushLog(
              i18n.t('ui:log.seatClaims', {
                seat: seatName(pid),
                claimType: i18n.t(`ui:claim.${act.claim.type}`),
              }),
            );
          }
          g = applyAction(g, act);
        }
      }

      // Human's choice.
      if (humanClaim && humanClaim.type === ActionType.Claim) {
        pushLog(
          i18n.t('ui:log.youClaim', {
            claimType: i18n.t(`ui:claim.${(humanClaim.claim as PendingClaim).type}`),
          }),
        );
        g = applyAction(g, humanClaim);
      } else {
        // Pass for the human.
        const passLegal = legalActions(g, 0).find((a) => a.type === ActionType.Pass);
        if (passLegal) g = applyAction(g, passLegal);
      }

      g = applyAction(g, { type: ActionType.ResolveClaims });
      commit(g);
    },
    [commit, pushLog],
  );

  // ---- The driver: react to phase changes ----
  useEffect(() => {
    const g = internal.game;
    clearTimers();

    if (g.phase === 'handOver' || g.phase === 'gameOver') {
      setAiThinking(false);
      return;
    }

    // AI seat's full turn (draw or discard/kong/win).
    if (
      (g.phase === 'toDraw' || g.phase === 'toDiscard') &&
      g.currentPlayer !== 0
    ) {
      setAiThinking(true);
      const t = window.setTimeout(() => {
        const cur = gameRef.current;
        if (cur.phase !== 'toDraw' && cur.phase !== 'toDiscard') return;
        const legal = legalActions(cur, cur.currentPlayer);
        if (legal.length === 0) return;
        const act = chooseAction(cur, cur.currentPlayer, legal);
        if (act.type === ActionType.DeclareWin) {
          pushLog(
            cur.currentPlayer === 0
              ? i18n.t('ui:log.youWinSelfDraw')
              : i18n.t('ui:log.seatWinsSelfDraw', { seat: seatName(cur.currentPlayer) }),
          );
        }
        commit(applyAction(cur, act));
      }, AI_TURN_DELAY);
      timers.current.push(t);
      return;
    }

    // Human draw is forced — auto-draw so the player only thinks about discards.
    if (g.phase === 'toDraw' && g.currentPlayer === 0) {
      setAiThinking(false);
      const legal = legalActions(g, 0);
      const draw = legal.find((a) => a.type === ActionType.Draw);
      if (draw) {
        const t = window.setTimeout(() => commit(applyAction(gameRef.current, draw)), 120);
        timers.current.push(t);
      }
      return;
    }

    // Human's discard phase — wait for input. Nothing to schedule.
    if (g.phase === 'toDiscard' && g.currentPlayer === 0) {
      setAiThinking(false);
      return;
    }

    // Claims window.
    if (g.phase === 'awaitingClaims') {
      setAiThinking(false);
      const humanLegal = legalActions(g, 0);
      const claimActs = humanLegal.filter((a) => a.type === ActionType.Claim);

      if (claimActs.length === 0) {
        // Human has no claim — resolve immediately (AI-only window).
        const t = window.setTimeout(() => resolveClaimWindow(null), 220);
        timers.current.push(t);
        return;
      }

      // Open a timed window for the human.
      const opts: ClaimOption[] = claimActs.map((a) => {
        const claim = (a as Extract<Action, { type: ActionType.Claim }>).claim;
        return { type: claim.type, action: a };
      });
      // Dedup chow labels that map to identical text but different tiles.
      setClaimOptions(opts);
      setClaimRemaining(1);

      const start = Date.now();
      const tick = window.setInterval(() => {
        const frac = Math.max(0, 1 - (Date.now() - start) / CLAIM_WINDOW_MS);
        setClaimRemaining(frac);
        if (frac <= 0) window.clearInterval(tick);
      }, 80);
      timers.current.push(tick);

      const t = window.setTimeout(() => resolveClaimWindow(null), CLAIM_WINDOW_MS);
      timers.current.push(t);
      return;
    }

    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [internal.game]);

  // Cleanup on unmount.
  useEffect(() => () => clearTimers(), []);

  const claimWindowOpen = claimOptions.length > 0;

  const state: ControllerState = useMemo(
    () => ({
      game: internal.game,
      aiThinking,
      claimWindow: {
        open: claimWindowOpen,
        options: claimOptions,
        remaining: claimRemaining,
      },
      log: internal.log,
    }),
    [internal.game, internal.log, aiThinking, claimWindowOpen, claimOptions, claimRemaining],
  );

  return {
    state,
    variant,
    seed: seedRef.current,
    newGame,
    humanDiscard,
    humanAction,
    /** Human chose a claim option from the window. */
    chooseClaim: (action: Action) => resolveClaimWindow(action),
    /** Human passed the claim window. */
    passClaim: () => resolveClaimWindow(null),
  };
}

function seatName(id: number): string {
  const keys = ['seat.youAi', 'seat.rightAi', 'seat.acrossAi', 'seat.leftAi'];
  const key = keys[id];
  return key ? i18n.t(`ui:${key}`) : `#${id}`;
}
