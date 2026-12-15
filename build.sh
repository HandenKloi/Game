#!/usr/bin/env bash
# Production build -> docs/ (served by GitHub Pages: branch, folder /docs).
# Minifies JS/CSS for Safari 15+, stamps a fresh cache-busting version, copies only used assets.
set -euo pipefail
cd "$(dirname "$0")"

ESB="npx -y esbuild@0.24.2"
BUILD="$(date -u +%y%m%d%H%M)"
OUT=docs

rm -rf "$OUT"
mkdir -p "$OUT/assets/textures"

$ESB game.js  --minify --target=safari15 --log-level=warning --outfile="$OUT/game.js"
$ESB style.css --minify --target=safari15 --log-level=warning --outfile="$OUT/style.css"

cp index.html manifest.json sw.js "$OUT/"
cp assets/icon-192.png assets/icon-512.png "$OUT/assets/"
for t in grass dirt stone water; do cp "assets/textures/$t.png" "$OUT/assets/textures/"; done

# Stamp the build id everywhere the dev version tag 4000 is used (query strings + SW cache name).
sed -i "s/v=4000/v=$BUILD/g" "$OUT/index.html" "$OUT/manifest.json" "$OUT/sw.js" "$OUT/game.js"
sed -i "s/aethernfall-v4000/aethernfall-$BUILD/" "$OUT/sw.js"
touch "$OUT/.nojekyll"

echo "build $BUILD"
du -sh "$OUT"; ls -la "$OUT" | tail -n +2
