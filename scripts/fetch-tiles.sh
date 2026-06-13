#!/usr/bin/env bash
#
# Download the Wikimedia Commons "MJ*.svg" mahjong tile set (by Cangjie6,
# CC BY-SA 4.0) into public/tiles/.
#
# URLs are pinned in scripts/tile-urls.tsv (one "<filename>\t<cdn-url>" per
# line), generated once from the MediaWiki imageinfo API so we fetch the exact
# original SVGs from the upload.wikimedia.org CDN. Regenerate that file with:
#
#   curl -fsSL --get "https://commons.wikimedia.org/w/api.php" \
#     --data-urlencode action=query --data-urlencode format=json \
#     --data-urlencode prop=imageinfo --data-urlencode iiprop=url \
#     --data-urlencode "titles=File:MJw1-.svg|File:MJw2-.svg|...|File:MJh8-.svg"
#
# Idempotent: skips files already present & non-empty. Throttled to respect
# Wikimedia rate limits (HTTP 429); slow but reliable.
#
# Usage:  bash scripts/fetch-tiles.sh [delay_seconds]
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/public/tiles"
LIST="$ROOT/scripts/tile-urls.tsv"
DELAY="${1:-4}"   # polite delay between files (seconds)
mkdir -p "$DEST"

ok=0; fail=0
while IFS=$'\t' read -r file url; do
  [[ -z "$file" ]] && continue
  out="$DEST/$file"
  if [[ -s "$out" ]]; then ok=$((ok+1)); continue; fi

  got=0
  for attempt in 1 2 3 4 5 6; do
    if curl -fsSL -A "mahjong-trainer/0.1 (asset vendoring; +https://example.local)" \
         "$url" -o "$out" && [[ -s "$out" ]] && head -c 200 "$out" | grep -qi "svg\|xml"; then
      got=1; break
    fi
    rm -f "$out"
    sleep $((attempt * attempt * 5))   # 5,20,45,80,125,180s backoff for 429
  done

  if [[ "$got" -eq 1 ]]; then
    ok=$((ok+1)); echo "  fetched $file"
  else
    fail=$((fail+1)); echo "  FAILED  $file ($url)" >&2
  fi
  sleep "$DELAY"
done < "$LIST"

echo "tiles: $ok ok, $fail failed -> $DEST"
[[ "$fail" -eq 0 ]]
