# Engine Notes — Mahjong Trainer

Handoff doc for the **frontend agent** and the project owner. Covers the public
API, state shapes, how scoring JSON works, an HONEST AI strength assessment, and
the tile-asset license/status. The engine lives in `src/engine/` and is
**framework-free** (no React) — pure functions + plain data.

---

## 1. How to run

```bash
npm install          # deps
npm run dev          # Vite dev server (placeholder App at src/App.tsx)
npm test             # Vitest — runs the engine unit tests
npm run build        # tsc -b + vite build (production)
npm run typecheck    # tsc -b --noEmit
bash scripts/fetch-tiles.sh   # (re)download tile SVGs into public/tiles/
```

- Test status at handoff: **80 tests across 8 files, all passing.**
- `npm install && npm run dev` boots; `npm test` runs green.

---

## 2. Public API (`src/engine/index.ts`)

Import **only** from `./engine`. The barrel re-exports everything stable.

### Lifecycle

```ts
import { createGame, applyAction, legalActions } from './engine';

let state = createGame('hk', 12345);          // (variant, seed) -> GameState
const moves = legalActions(state, state.currentPlayer);  // Action[]
state = applyAction(state, moves[0]);          // pure: returns NEW state
```

- `createGame(variant, seed)` — deterministic single-hand game. Seat 0 = human,
  also dealer (East), round wind East. Fully reproducible from `(variant, seed)`.
- `applyAction(state, action)` — reducer. **Never mutates** `state`; returns a
  fresh `GameState`. Throws on an illegal action (defensive — always pick from
  `legalActions`).
- `legalActions(state, playerId)` — every legal `Action` for that seat right
  now. The UI/AI must only ever dispatch actions from here.

### AI

```ts
import { chooseAction } from './engine';
const ai = chooseAction(state, 1, legalActions(state, 1)); // picks one legal action
state = applyAction(state, ai);
```

### Scoring (call directly if you want a breakdown outside a game)

```ts
import { scoreHand } from './engine';
const breakdown = scoreHand(concealedTiles, melds, scoreContext); // ScoreBreakdown | null
```

### Other exports

Tile model (`buildFullSet`, `kindIdOf`, `parseKindId`, predicates,
`compareTiles`), asset mapping (`assetPath`, `assetFilename`), RNG (`createRng`,
`shuffle`), meld/win helpers (`isWinningHand`, `decomposeWinningHand`,
`decomposeStandard`), claim helpers (`resolveClaims`, `chowCompletions`,
`seatToLeftOf`), and `getTable`/`valueOf` for reading scoring tables.

---

## 3. Driving the game loop (frontend recipe)

The state machine has these phases: `dealing → toDiscard → awaitingClaims →
(toDraw → toDiscard …) → handOver`.

1. **toDraw**: current player's only move is `draw` (flowers auto-replace).
2. **toDiscard**: current player `discard`s a tile, or `declareKong`
   (concealed/added), or `declareWin` (self-draw).
3. **awaitingClaims**: after a discard, *other* seats may register a `claim`
   (`win`/`pung`/`kong`/`chow`) or `pass`. Collect each non-current seat's
   choice, dispatch them, then dispatch a single **`{ type: 'resolveClaims' }`**
   to settle the window by priority. If nobody claimed, play passes left to
   `toDraw`.
4. **handOver**: `state.result` holds the `HandResult` (winner + `ScoreBreakdown`,
   or `winnerId: null` for an exhaustive draw).

The self-play test in `src/engine/game.test.ts` (`runToCompletion`) is a working
reference driver — copy its control flow.

**Claim priority** (in `resolveClaims`): `win > pung/kong > chow`; chow is only
offered to the seat on the discarder's **left** (next clockwise). Ties resolved
by nearest seat clockwise from the discarder.

---

## 4. GameState shape (`src/engine/types.ts`)

```ts
GameState {
  variant: 'hk' | 'mcr'
  seed: number
  wall: Tile[]            // live wall, draw from front
  deadWall: Tile[]        // 14 tiles; flower/kong replacements from the back
  players: Player[]       // 4 seats, index 0..3
  currentPlayer: number
  phase: Phase
  roundWind: Wind
  dealer: number
  lastDiscard: { tile, playerId } | null
  pendingClaims: PendingClaim[]
  drewReplacement: boolean   // last draw was a kong/flower replacement (槓上/海底 context)
  result: HandResult | null
  turn: number               // monotonic; handy for React keys
}

Player {
  id; isHuman; seatWind
  hand: Tile[]      // concealed, sorted by compareTiles
  melds: Meld[]     // exposed + concealed
  flowers: Tile[]   // set-aside bonus tiles
  discards: Tile[]  // this seat's river
}

Tile  { id: 0..143; kindId: string; kind: TileKind }   // id = unique instance
Meld  { type: 'chow'|'pung'|'kong'; tiles; concealed; kongKind?; claimedFrom? }
```

`Tile.id` uniquely identifies a physical tile (good for animations/keys);
`Tile.kindId` is the face (e.g. `d3`, `we`, `dr`, `f1`). Asset path via
`assetPath(tile.kind)`.

---

## 5. Scoring JSON — how to correct values

Scoring is **data-driven**. The code reads values; it does not hardcode them.

- `src/engine/scoring/hk.scoring.json` — Hong Kong faan table.
- `src/engine/scoring/mcr.scoring.json` — Chinese Official (MCR) point table.
- `src/engine/scoring/scoring.schema.json` — documents the shape.

Each pattern row:

```json
{ "id": "all_pungs", "name_en": "All Pungs", "name_zh": "对对和",
  "value": 6, "implemented": true }
```

- **To change a score**: edit `value`. No code change, no rebuild logic.
- `implemented: true` means the engine's detector actually recognizes the
  pattern and will award it. `implemented: false` rows are **documentation only**
  (the full roster) and are NOT awarded yet — they exist so the table is
  complete and a value can be dropped in the moment a detector is added.
- `perTile` (flowers) and `perOccurrence` (e.g. each HK dragon pung) multiply
  `value` by the matched count.
- HK `payout` block = the `faan → payout` doubling table + limit cap.
- MCR `payment` block documents the additive 8-base payment model.

### IMPORTANT honesty about the values

The authoritative project rules doc **`docs/rules-and-strategy.md`** has landed,
and both JSON tables have been **aligned to it** (`verification.status =
"ALIGNED_TO_PROJECT_RULES_DOC"`).

- **MCR point VALUES per tier (88/64/…/1) are authoritative** and the pattern
  roster + Chinese names are now reconciled against the rules doc (E.2). One
  flagged cross-source dispute remains in-band: **双暗杠 (Two Concealed Kongs) =
  8** here (WMO default) vs 6 in some CN sources.
- **HK values follow the rules doc's DOCUMENTED DEFAULT** (E.1): 3-faan minimum,
  **10-faan cap** (not 13), the **Traditional/新章 faan→units curve** (3f=8,
  4f=16, 5f=24, 6f=32, 7f=48, 8f=64, 9f=96, 10f=128). HK remains **house-variable**
  — the doc flags 小四喜, 缺一门, 花槓, and the whole faan→units curve as DISPUTED.
  These are meant to be config flags.
- To change any value: edit the JSON. The HK payout is now a **table lookup**
  (`payout.table`), not a formula, so non-power-of-two curves work.

### What the scorer actually detects (be precise with users)

Implemented detectors (in `src/engine/scoring/detectors.ts`): full flush, half
flush, all honors, all terminals, all simples, all pungs, all chows (simplified),
2/3/4 concealed pungs, 2/3/4 kongs (concealed/melded variants), big/little three
dragons, dragon pung(s), big/little four winds, seat/round wind pungs, pung of
terminals-or-honors, all green, one-voided-suit, no-honor-tiles, thirteen
orphans, seven pairs, concealed-hand / fully-concealed, self-draw, last-tile,
kong-replacement, robbing-the-kong, flowers.

**NOT yet detected** (present in JSON as `implemented:false`): the MCR
shifted/mixed chow & pung families, knitted straights, pure straight, nine gates,
quadruple chow, all-fives, reversible tiles, tile hog, edge/closed/single wait,
and similar. `平和`/all-chows is a **simplified** detector (it does not enforce
the value-pair / two-sided-wait constraints of strict 平和). The MCR
"non-repeat / exclusion" lattice is **only partially** applied (obvious cases
like big-three-dragons suppressing dragon-pung are handled in the detectors; the
full official exclusion rules are not). So for hands with overlapping patterns,
the MCR total is an **approximation** — correct for simple hands, potentially
over/under for complex ones. This is the biggest known correctness gap.

---

## 6. AI strength — honest assessment

**Level: beginner to lower-intermediate. A sparring partner, not an opponent.**

`chooseAction` (`src/engine/ai/ai.ts`) is deterministic and uses:

- **Win**: always declares a win when legal (greedy).
- **Discard**: keeps a simplified standard-form **shanten** estimate low and
  prefers discarding low-"connection" tiles — isolated honors/terminals go first.
  Light **defensive bias**: avoids feeding a tile of a kind an opponent recently
  melded.
- **Claim**: pungs/kongs/chows only when the claim lowers its shanten estimate;
  otherwise passes. Prefers pung/kong over chow.
- **Kong**: declares concealed/added kongs only when not already near tenpai, so
  it won't wreck a good hand.

### What it does NOT do (limitations — state these plainly)

- It does **not** read opponents' discards to infer their waits, nor compute real
  tile-danger/safe-tile defense beyond the "don't feed a just-melded kind" bias.
- It does **not** plan toward specific yaku/faan or the variant minimum — it just
  pushes toward *any* complete hand. In MCR this means it can reach a shape that
  is **below the 8-point minimum** and be unable to legally win; it does not steer
  to clear the minimum.
- The **shanten estimator is a heuristic**, not a proven-optimal calculator, and
  ignores seven-pairs / thirteen-orphans shapes in its estimate.
- No look-ahead, no opponent modeling, no probability of draw.

It plays **legally** (only ever returns an action from the supplied legal set —
unit-tested) and **sensibly enough** to be a believable table filler. Don't sell
it as "smart".

---

## 7. Tile assets

- Set: Wikimedia Commons **MJ\*.svg** by **Cangjie6**.
- License: **CC BY-SA 4.0** — attribution + share-alike required. **Not public
  domain** (the brief's guess was half-wrong). Full details + obligations in
  **TILES_LICENSE.md**. If a permissive-only set is needed, this must be swapped.
- Mapping: `src/engine/assets.ts` → `assetPath(tile.kind)` returns
  `/tiles/<file>.svg`. Error-prone points (dragon order MJd1/2/3 = Red/Green/White;
  seasons MJh1–4 before flowers MJh5–8) are asserted by `assets.test.ts`.
- Vendored into `public/tiles/`. Re-fetch via `bash scripts/fetch-tiles.sh`
  (URLs pinned in `scripts/tile-urls.tsv`; throttled because Wikimedia
  rate-limits bulk downloads with HTTP 429).
- **Fetch status at handoff: all 42 / 42 tile SVGs vendored** into
  `public/tiles/` (~1.9 MB, validated as real SVG, not error pages). If you ever
  need to re-fetch, the script is idempotent and resumes; Wikimedia rate-limits
  bulk downloads so it is throttled and can take a few minutes. The engine/mapping
  work regardless — a missing file just 404s in the browser, so the UI should
  still render a fallback for absent images.

---

## 8. What's complete vs partial

| Area | Status |
| --- | --- |
| Tile model (144 tiles, ids, kinds, predicates) | **Complete** |
| Asset filename mapping (verified) | **Complete** |
| Seeded RNG + reproducible shuffle/deal | **Complete** |
| Wall / dead wall / flower auto-replacement | **Complete** |
| Meld detection (chow/pung/kong) | **Complete** |
| Standard hand decomposition | **Complete** |
| Win detection incl. thirteen orphans, seven pairs | **Complete** |
| Legal-move enumeration + claim priority | **Complete** |
| Game state machine (draw/discard/claim/kong/win/draw-game) | **Complete (single hand)** |
| Scoring engine (reads JSON, minimums, payments) | **Complete framework** |
| Scoring pattern COVERAGE | **Partial** — common patterns only; many MCR patterns `implemented:false`; MCR exclusion lattice partial; HK values house-variable |
| AI opponents | **Complete but weak** (beginner; see §6) |
| Multi-hand match (dealer rotation, wind advance, cumulative scores) | **Not built** — one `createGame` = one hand; caller orchestrates matches |
| React UI / learn-mode | **Not built** — owned by frontend agent |

Nothing here is overclaimed: the engine is *correct for what it detects*, with
the scoring-coverage and AI-strength gaps called out above.
