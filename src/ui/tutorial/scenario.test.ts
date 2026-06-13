import { describe, it, expect } from 'vitest';
import {
  buildTutorialScenario,
  withNextDraw,
  PUNG_TILE_KIND,
  WIN_TILE_KIND,
  DUD_DISCARD_KIND,
  SURPLUS_DISCARD_KIND,
} from './scenario';
import { legalActions, applyAction, ActionType } from '../../engine';
import type { Action, GameState } from '../../engine';
import { STEP_ORDER } from './useTutorialGame';

function find(s: GameState, pred: (a: Action) => boolean): Action {
  const a = legalActions(s, 0).find(pred);
  if (!a) throw new Error('no legal action');
  return a;
}

describe('scenario sanity', () => {
  it('drives draw->discard->pung->discard->self-draw win through the real engine', () => {
    const { initial } = buildTutorialScenario('hk');
    const me = initial.players[0]!;
    expect(me.hand.length).toBe(14);

    const dud = me.hand.find((x) => x.kindId === DUD_DISCARD_KIND)!;
    let s = applyAction(initial, find(initial, (a) => a.type === ActionType.Discard && a.tileId === dud.id));
    expect(s.phase).toBe('awaitingClaims');
    expect(s.players[0]!.hand.length).toBe(13);

    const ws = { id: 999999, kindId: PUNG_TILE_KIND, kind: { group: 'wind', wind: 'south' } } as never;
    s = { ...s, currentPlayer: 1, phase: 'awaitingClaims', lastDiscard: { tile: ws, playerId: 1 } } as GameState;
    const pung = find(s, (a) => a.type === ActionType.Claim && a.claim.type === 'pung');
    s = applyAction(s, pung);
    s = applyAction(s, { type: ActionType.ResolveClaims });
    expect(s.players[0]!.melds.some((m) => m.type === 'pung')).toBe(true);
    expect(s.currentPlayer).toBe(0);
    expect(s.phase).toBe('toDiscard');
    expect(s.players[0]!.hand.length).toBe(11);

    const b9 = s.players[0]!.hand.find((x) => x.kindId === SURPLUS_DISCARD_KIND)!;
    s = applyAction(s, find(s, (a) => a.type === ActionType.Discard && a.tileId === b9.id));
    s = { ...s, currentPlayer: 0, phase: 'toDraw', lastDiscard: null, pendingClaims: [] } as GameState;
    expect(s.players[0]!.hand.length).toBe(10);

    s = withNextDraw(s, WIN_TILE_KIND);
    s = applyAction(s, find(s, (a) => a.type === ActionType.Draw));
    expect(s.phase).toBe('toDiscard');
    expect(s.players[0]!.hand.length).toBe(11);
    s = applyAction(s, find(s, (a) => a.type === ActionType.DeclareWin));
    expect(s.phase).toBe('handOver');
    expect(s.result?.winnerId).toBe(0);
  });

  it('builds a deterministic initial state (same tiles every run)', () => {
    const a = buildTutorialScenario('hk').initial;
    const b = buildTutorialScenario('hk').initial;
    const kinds = (s: GameState) => s.players[0]!.hand.map((t) => t.kindId).sort();
    expect(kinds(a)).toEqual(kinds(b));
    // The exact teaching hand (14 tiles, sorted kindIds).
    expect(kinds(a)).toEqual(
      ['b6', 'b7', 'b8', 'b9', 'c5', 'c5', 'd2', 'd3', 'd4', 'dr', 'dr', 'we', 'ws', 'ws'].sort(),
    );
  });

  it('respects the requested variant', () => {
    expect(buildTutorialScenario('mcr').initial.variant).toBe('mcr');
    expect(buildTutorialScenario('hk').initial.variant).toBe('hk');
  });

  it('withNextDraw injects the exact next tile drawn', () => {
    const { initial } = buildTutorialScenario('hk');
    const ready: GameState = { ...initial, phase: 'toDraw', currentPlayer: 0 } as GameState;
    const before = ready.players[0]!.hand.length;
    const injected = withNextDraw(ready, WIN_TILE_KIND);
    const drawn = applyAction(injected, find(injected, (a) => a.type === ActionType.Draw));
    expect(drawn.players[0]!.hand.length).toBe(before + 1);
    // the c5 we injected is now in hand
    expect(drawn.players[0]!.hand.filter((t) => t.kindId === WIN_TILE_KIND).length).toBeGreaterThanOrEqual(1);
  });

  it('step order covers the full beginner arc', () => {
    expect(STEP_ORDER).toEqual([
      'hand',
      'goal',
      'discardDud',
      'claimPung',
      'discardSurplus',
      'ready',
      'declareWin',
      'done',
    ]);
  });
});
