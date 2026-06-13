# Mahjong Trainer

A web app for learning and practising Mahjong, supporting two variants:

- **Hong Kong / Cantonese** (faan 番 system)
- **Chinese Official / 国标 (MCR)** — 81-fan, 8-point minimum

Built on a **framework-free rules & scoring engine** (pure TypeScript, no React)
with seeded-reproducible games, AI opponents, and a data-driven scoring system.

## Stack

Vite + React 18 + TypeScript (strict) + Tailwind. Vitest for engine unit tests.

## Quick start

```bash
npm install
npm run dev      # dev server (placeholder UI)
npm test         # run engine unit tests
npm run build    # production build
```

Download the tile images (CC BY-SA 4.0, see `TILES_LICENSE.md`):

```bash
bash scripts/fetch-tiles.sh
```

## Layout

```
src/engine/            framework-free engine (pure functions)
  tiles.ts             144-tile model, kinds, predicates
  assets.ts            tile -> Wikimedia SVG filename mapping
  rng.ts               seeded RNG + shuffle
  melds.ts             chow/pung/kong + standard hand decomposition
  win.ts               win detection (+ thirteen orphans, seven pairs)
  legal.ts             legal-move enumeration + claim priority
  game.ts              createGame / applyAction state machine
  scoring/             data-driven scoring (JSON tables + detectors + scorer)
  ai/                  AI opponents (shanten heuristic + policy)
  index.ts             PUBLIC API (import only from here)
src/App.tsx            minimal placeholder (real UI owned by frontend agent)
public/tiles/          vendored tile SVGs
scripts/fetch-tiles.sh tile downloader (idempotent, throttled)
```

## Docs

- **`ENGINE_NOTES.md`** — public API, GameState shape, scoring-JSON guide,
  honest AI strength assessment, and what's complete vs partial. **Read this
  before building on the engine.**
- **`TILES_LICENSE.md`** — tile-image license (CC BY-SA 4.0) + attribution.

## Status & honesty

The engine is correct for what it detects, with two clearly-documented gaps:
scoring **pattern coverage** is partial (common patterns implemented; many MCR
patterns are roster-only; HK values are house-variable placeholders) and the
**AI is beginner-level**. See `ENGINE_NOTES.md` §5–§6 for specifics — nothing is
overclaimed.
