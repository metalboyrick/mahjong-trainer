# Tile Image Asset License & Attribution

## Source set

The tile faces in `public/tiles/` are the **"MJ\*.svg" oblique Mahjong tile
set** from Wikimedia Commons, created by the Commons user **Cangjie6**.

- Commons category: <https://commons.wikimedia.org/wiki/Category:SVG_Oblique_illustrations_of_Mahjong_tiles>
- Example file page: <https://commons.wikimedia.org/wiki/File:MJt1-.svg>

## License (VERIFIED)

**Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**

- License deed: <https://creativecommons.org/licenses/by-sa/4.0/>

This was verified two independent ways on **2026-06-13**:

1. A research pass that opened individual Commons file pages and quoted the
   license box.
2. A direct call to the MediaWiki `imageinfo` API
   (`prop=imageinfo&iiprop=url|extmetadata`) for all 42 files, which returned
   `LicenseShortName = "CC BY-SA 4.0"` and `Artist = "Cangjie6"` for the set.

> NOTE: CC BY-SA 4.0 is an **attribution + share-alike copyleft** license, not
> public domain. The original task brief guessed "public-domain / open-licensed";
> the *open-licensed* half is correct, the *public-domain* half is **not**. This
> has obligations (see below). If a permissive-only (PD/CC0/MIT-art) set is
> required for the product, this set must be swapped — flag for product/legal.

## What CC BY-SA 4.0 requires of this project

When the app ships these images you must:

1. **Attribute** — credit the author (**Cangjie6**), provide a link to the
   license, and indicate if you changed the files. A visible credit (e.g. an
   "About / Credits" screen) referencing this file satisfies this.
2. **Share-alike** — if you **modify** the SVGs (recolor, re-draw, re-export),
   the *derivative tile images* must be released under CC BY-SA 4.0 (or a
   compatible license). This copyleft applies to the images, **not** to your
   application code — using the images as-is in a larger work does not relicense
   your code.
3. **Keep the license notice** — retain this file (or equivalent notice) with
   the distributed assets.

Required attribution string (suggested):

> Mahjong tile images by Cangjie6 (Wikimedia Commons), licensed under
> CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/

## Files

42 distinct faces, mapped in `src/engine/assets.ts`:

| Group | Files |
| --- | --- |
| Characters (萬) 1–9 | `MJw1-.svg` … `MJw9-.svg` |
| Bamboo (索) 1–9 | `MJs1-.svg` … `MJs9-.svg` |
| Dots (筒) 1–9 | `MJt1-.svg` … `MJt9-.svg` |
| Winds E/S/W/N | `MJf1-.svg` … `MJf4-.svg` |
| Dragons Red/Green/White (中/發/白) | `MJd1-.svg` / `MJd2-.svg` / `MJd3-.svg` |
| Seasons Spring→Winter | `MJh1-.svg` … `MJh4-.svg` |
| Flowers Plum/Orchid/Chrysanthemum/Bamboo | `MJh5-.svg` … `MJh8-.svg` |

Exact CDN source URLs are pinned in `scripts/tile-urls.tsv`. Re-fetch with
`bash scripts/fetch-tiles.sh` (idempotent, throttled).

## Fetch status

All **42 / 42** SVGs are vendored in `public/tiles/` (validated as real SVG).
Wikimedia rate-limits bulk downloads (HTTP 429); the fetch script handles this
with backoff and is idempotent.
