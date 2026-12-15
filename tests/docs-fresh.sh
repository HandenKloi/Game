#!/usr/bin/env bash
# Fails if the committed docs/ build is out of date with the sources ("forgot ./build.sh").
# Builds into _ci/ and compares it with docs/, ignoring the per-build timestamp tag.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=_ci ./build.sh >/dev/null
norm(){ rm -rf "$2"; cp -r "$1" "$2"; find "$2" -type f \( -name '*.js' -o -name '*.html' -o -name '*.json' \) -exec sed -Ei 's/v=[0-9]{10}/v=BUILD/g; s/aethernfall-[0-9]{10}/aethernfall-BUILD/g' {} +; }
T="$(mktemp -d)"; norm docs "$T/docs"; norm _ci "$T/ci"
if diff -r "$T/docs" "$T/ci" >/dev/null; then echo "docs/ is up to date"; rm -rf "$T"; else
  echo "docs/ is stale — run ./build.sh and commit docs/" >&2; diff -rq "$T/docs" "$T/ci" >&2 || true; rm -rf "$T"; exit 1; fi
