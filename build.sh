#!/usr/bin/env bash
# Production build -> docs/ (served by GitHub Pages: branch, folder /docs).
# Minifies JS/CSS for Safari 15+, stamps a fresh cache-busting version, copies only used assets.
set -euo pipefail
cd "$(dirname "$0")"

ESB="npx -y esbuild@0.24.2"
BUILD="$(date -u +%y%m%d%H%M)"
OUT="${OUT:-docs}"
case "$OUT" in ""|/*|*..*) echo "build: OUT must be a relative folder inside the repo" >&2; exit 1;; esac

# Dev cache-bust tag (e.g. 4001) is read from index.html, not hardcoded; every file must agree on it,
# otherwise the build would ship without a fresh cache key and phones would keep the old version.
DEV="$(grep -o 'game\.js?v=[0-9A-Za-z]*' index.html | head -1 | cut -d= -f2)"
[ -n "$DEV" ] || { echo "build: no game.js?v=<tag> in index.html" >&2; exit 1; }
grep -q "aethernfall-v$DEV'" sw.js || { echo "build: sw.js CACHE_NAME is not aethernfall-v$DEV" >&2; exit 1; }
for f in style.css manifest.json; do
  grep -q "$f?v=$DEV" index.html || { echo "build: index.html has no $f?v=$DEV" >&2; exit 1; }
done

rm -rf "$OUT"
mkdir -p "$OUT/assets/textures"

# Core + mods are bundled into one file (mods register through globalThis.AE).
MODS_ORDER="mods/economy.js mods/quests.js mods/life.js mods/fun.js mods/hero.js mods/story.js mods/world.js"
cat game.js $(for m in $MODS_ORDER; do [ -f "$m" ] && echo "$m"; done) > "$OUT/.bundle.js"
$ESB "$OUT/.bundle.js" --minify --target=safari15 --log-level=warning --outfile="$OUT/game.js"
rm "$OUT/.bundle.js"
$ESB style.css --minify --target=safari15 --log-level=warning --outfile="$OUT/style.css"

cp index.html manifest.json sw.js "$OUT/"
sed -i '/src="mods\//d' "$OUT/index.html"
sed -i "s#'./mods/[a-z]*\.js?v=$DEV',##g" "$OUT/sw.js"
cp assets/icon-192.png assets/icon-512.png assets/apple-touch-icon.png assets/splash.webp "$OUT/assets/"
for t in grass dirt stone water; do cp "assets/textures/$t.png" "$OUT/assets/textures/"; done
mkdir -p "$OUT/assets/audio"; cp -r assets/audio/sfx assets/audio/amb assets/audio/music assets/audio/CREDITS.md "$OUT/assets/audio/"

# Stamp the build id everywhere the dev tag is used (query strings + SW cache name).
sed -i "s/v=$DEV/v=$BUILD/g" "$OUT/index.html" "$OUT/manifest.json" "$OUT/sw.js" "$OUT/game.js"
sed -i "s/aethernfall-v$DEV/aethernfall-$BUILD/" "$OUT/sw.js"
grep -q "aethernfall-$BUILD" "$OUT/sw.js" || { echo "build: failed to stamp SW cache name" >&2; exit 1; }
if grep -q "mods/" "$OUT/index.html" "$OUT/sw.js"; then echo "build: mod references left in docs/" >&2; exit 1; fi
touch "$OUT/.nojekyll"

echo "build $BUILD"
du -sh "$OUT"; ls -la "$OUT" | tail -n +2
