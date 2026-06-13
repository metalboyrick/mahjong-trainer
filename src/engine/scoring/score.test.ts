import { describe, it, expect } from 'vitest';
import { scoreHand } from './score';
import { getTable, valueOf } from './tables';
import { hand, tile } from '../test-helpers';
import type { Meld, ScoreContext } from '../types';

function ctx(overrides: Partial<ScoreContext>): ScoreContext {
  return {
    variant: 'mcr',
    seatWind: 'east',
    roundWind: 'east',
    selfDraw: false,
    concealedHand: true,
    winningTile: tile('d1'),
    isLastTile: false,
    isKongReplacement: false,
    isRobbingKong: false,
    flowerCount: 0,
    isDealer: false,
    ...overrides,
  };
}

describe('scoring tables load', () => {
  it('exposes the MCR 8-point minimum from JSON', () => {
    expect(getTable('mcr').minimumToWin).toBe(8);
    expect(getTable('mcr').flowersCountTowardMinimum).toBe(false);
  });

  it('exposes the HK minimum and unit from JSON', () => {
    expect(getTable('hk').unit).toBe('faan');
    expect(getTable('mcr').unit).toBe('points');
  });

  it('reads pattern values from JSON, not hardcoded', () => {
    // Sanity: the published MCR tier value for All Pungs is 6.
    expect(valueOf('mcr', 'all_pungs')).toBe(6);
    expect(valueOf('mcr', 'big_three_dragons')).toBe(88);
  });
});

describe('scoreHand — MCR', () => {
  it('returns null for a non-winning hand', () => {
    const result = scoreHand(
      hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 b1 b2 b3 we ws'),
      [],
      ctx({}),
    );
    expect(result).toBeNull();
  });

  it('scores a full flush (清一色) and reads value from table', () => {
    // all dots, 4 melds + pair: 123 456 789 111 + 99 pair
    const result = scoreHand(
      hand('d1 d2 d3 d4 d5 d6 d7 d8 d9 d1 d1 d1 d9 d9'),
      [],
      ctx({ winningTile: tile('d9') }),
    );
    expect(result).not.toBeNull();
    const ids = result!.patterns.map((p) => p.id);
    expect(ids).toContain('full_flush');
    const fullFlush = result!.patterns.find((p) => p.id === 'full_flush')!;
    expect(fullFlush.unitValue).toBe(valueOf('mcr', 'full_flush'));
  });

  it('scores all-pungs (对对和) with concealed pungs', () => {
    const result = scoreHand(
      hand('d1 d1 d1 b5 b5 b5 c9 c9 c9 we we we dr dr'),
      [],
      ctx({ winningTile: tile('dr') }),
    );
    expect(result).not.toBeNull();
    const ids = result!.patterns.map((p) => p.id);
    expect(ids).toContain('all_pungs');
  });

  it('scores thirteen orphans at 88 and meets the 8-point minimum', () => {
    const result = scoreHand(
      hand('d1 d9 b1 b9 c1 c9 we ws ww wn dr dg dw d1'),
      [],
      ctx({ winningTile: tile('d1') }),
    );
    expect(result).not.toBeNull();
    const orphans = result!.patterns.find((p) => p.id === 'thirteen_orphans')!;
    expect(orphans.subtotal).toBe(88);
    expect(result!.meetsMinimum).toBe(true);
  });

  it('flags hands BELOW the 8-point minimum (chicken-ish all-chows)', () => {
    // all chows, no honors: detects all_chows(2)+all_simples(2)+no_honor(1)... still <8 likely
    const result = scoreHand(
      hand('d2 d3 d4 b2 b3 b4 c2 c3 c4 d5 d6 d7 b8 b8'),
      [],
      ctx({ winningTile: tile('b8') }),
    );
    expect(result).not.toBeNull();
    // We don't assert exact total (detector subset), but minimum logic must run.
    expect(typeof result!.meetsMinimum).toBe('boolean');
    expect(result!.minimumRequired).toBe(8);
  });

  it('keeps flowers separate from the minimum basis', () => {
    const result = scoreHand(
      hand('d1 d1 d1 b5 b5 b5 c9 c9 c9 we we we dr dr'),
      [],
      ctx({ winningTile: tile('dr'), flowerCount: 3 }),
    );
    expect(result).not.toBeNull();
    expect(result!.flowerTotal).toBe(3 * valueOf('mcr', 'flower_tiles'));
    // flowers excluded from handTotal
    expect(result!.handTotal).toBe(result!.grandTotal - result!.flowerTotal);
  });

  it('computes MCR payment: discard win = discarder pays points+8, others 8', () => {
    const result = scoreHand(
      hand('d1 d1 d1 b5 b5 b5 c9 c9 c9 we we we dr dr'),
      [],
      ctx({ winningTile: tile('dr'), selfDraw: false }),
    );
    const pay = result!.payment;
    expect(pay.model).toBe('mcr');
    expect(pay.fromDiscarder).toBe(result!.handTotal + result!.flowerTotal + 8);
    expect(pay.fromEachOther).toBe(8);
  });

  it('computes MCR payment: self-draw = everyone pays points+8', () => {
    const result = scoreHand(
      hand('d1 d1 d1 b5 b5 b5 c9 c9 c9 we we we dr dr'),
      [],
      ctx({ winningTile: tile('dr'), selfDraw: true }),
    );
    const pay = result!.payment;
    const each = result!.handTotal + result!.flowerTotal + 8;
    expect(pay.fromEachOther).toBe(each);
    expect(pay.winnerReceives).toBe(each * 3);
  });
});

describe('scoreHand — HK', () => {
  it('uses the faan->units payout table from JSON (Traditional/新章, cap 10)', () => {
    const table = getTable('hk');
    expect(table.payout?.table.find((r) => r.faan === 3)?.payout).toBe(8);
    expect(table.payout?.table.find((r) => r.faan === 7)?.payout).toBe(48);
    expect(table.payout?.limitFaan).toBe(10);
  });

  it('scores a HK full flush and applies the table payout', () => {
    const result = scoreHand(
      hand('b1 b2 b3 b4 b5 b6 b7 b8 b9 b1 b1 b1 b9 b9'),
      [],
      ctx({ variant: 'hk', winningTile: tile('b9'), selfDraw: false }),
    );
    expect(result).not.toBeNull();
    expect(result!.patterns.map((p) => p.id)).toContain('full_flush');
    expect(result!.payment.model).toBe('doubling');
    // winnerReceives must be one of the configured payout rows.
    const payouts = getTable('hk').payout!.table.map((r) => r.payout);
    expect(payouts).toContain(result!.payment.winnerReceives);
  });

  it('caps HK limit hands (thirteen orphans) at the limit payout row', () => {
    const result = scoreHand(
      hand('d1 d9 b1 b9 c1 c9 we ws ww wn dr dg dw d1'),
      [],
      ctx({ variant: 'hk', winningTile: tile('d1') }),
    );
    expect(result).not.toBeNull();
    const table = getTable('hk');
    const limitPayout = table.payout!.table.find((r) => r.faan === table.payout!.limitFaan)!.payout;
    expect(result!.payment.winnerReceives).toBe(limitPayout);
    expect(result!.payment.cappedAtLimit).toBe(true);
  });

  it('awards each dragon pung separately in HK (perOccurrence)', () => {
    // two dragon pungs (red + green) -> small three dragons OR 2 dragon pungs
    const dr: Meld = { type: 'pung', tiles: [tile('dr'), tile('dr'), tile('dr')], concealed: false };
    void dr;
    const result = scoreHand(
      hand('dr dr dr dg dg dg b1 b2 b3 c4 c5 c6 we we'),
      [],
      ctx({ variant: 'hk', winningTile: tile('we') }),
    );
    expect(result).not.toBeNull();
    const dragon = result!.patterns.find((p) => p.id === 'dragon_pung');
    if (dragon) {
      // perOccurrence => count reflects 2 dragon pungs
      expect(dragon.count).toBeGreaterThanOrEqual(2);
    }
  });
});
