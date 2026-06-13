/**
 * Loads and indexes the scoring JSON tables.
 *
 * The scorer NEVER hardcodes a point/faan value: it looks each pattern up here
 * by `id`. To correct a value, edit the JSON — no code change needed.
 */
import hkJson from './hk.scoring.json';
import mcrJson from './mcr.scoring.json';
import type { Variant } from '../types';

export interface ScoringPattern {
  id: string;
  name_en: string;
  name_zh?: string;
  value: number;
  implemented?: boolean;
  perTile?: boolean;
  perOccurrence?: boolean;
  limit?: boolean;
}

export interface ScoringTable {
  variant: Variant;
  displayName: string;
  minimumToWin: number;
  flowersCountTowardMinimum: boolean;
  unit: 'faan' | 'points';
  patterns: ScoringPattern[];
  payout?: {
    model: string;
    base: number;
    limitFaan: number;
    table: { faan: number; payout: number }[];
  };
  payment?: { model: string };
  verification?: { status: string; note: string };
}

const TABLES: Record<Variant, ScoringTable> = {
  hk: hkJson as unknown as ScoringTable,
  mcr: mcrJson as unknown as ScoringTable,
};

/** Get the full scoring table for a variant. */
export function getTable(variant: Variant): ScoringTable {
  return TABLES[variant];
}

/** Build an id -> pattern index for O(1) value lookups. */
export function indexTable(variant: Variant): Map<string, ScoringPattern> {
  const m = new Map<string, ScoringPattern>();
  for (const p of getTable(variant).patterns) m.set(p.id, p);
  return m;
}

/** Look up the numeric value for a pattern id (throws if missing). */
export function valueOf(variant: Variant, id: string): number {
  const p = indexTable(variant).get(id);
  if (!p) throw new Error(`Unknown scoring pattern "${id}" for variant ${variant}`);
  return p.value;
}
