# Tests

Needs Node and Playwright (`npm i -D playwright && npx playwright install chromium` locally; preinstalled in the cloud sandbox).

```bash
# dev tree: core + mods loaded as separate scripts
python3 -m http.server 8780 &
node tests/smoke.js http://localhost:8780/

# production bundle (after ./build.sh)
(cd docs && python3 -m http.server 8781 &)
node tests/smoke.js http://localhost:8781/

# optional: save screenshots of every zone and menu tab
node tests/smoke.js http://localhost:8780/ --shots /tmp/shots
```

`smoke.js` checks in portrait (393×852) and landscape (852×393):
- all mod items are registered and the menu has 5 tabs;
- 30 s of simulated play in each zone throws no errors;
- the camp quest board and dice gambler are reachable;
- a save/reload keeps the data of all four mods;
- save safety: the export code decodes, a bad code is rejected, import restores progress and keeps the old one as backup, a corrupted main slot falls back to the backup, "start over" wipes both slots;
- the home-screen hint stays hidden outside iOS Safari, and in an emulated iOS Safari tab it shows once and the settings show the storage warning.

- mod robustness: a mod save is migrated to a new `version`, a broken mod is disabled after 3 errors while the game keeps running (and shows up in Settings), the "new version" banner appears when `index.html` has a newer build;
- the service worker precaches the app shell;
- frame budget: a mod that eats the frame gets its `update` halved and shows in the FPS overlay.
- Frost Pass (4.4): a 4.3 save loads and its portal leads on to the pass, the pass spawns its enemies, a frost bolt slows, the leap is locked below level 7 and hits and stuns above it, the boss telegraphs ice spikes, the pass has its own music track;
- test link `?zone=frostpass`: opens that zone at level 7 in its own save slot, the main save stays untouched, an unknown zone falls back to the main save.

It exits with code 1 if a check fails.

`tests/docs-fresh.sh` builds into `_ci/` and fails if the committed `docs/` differs from it (ignoring the build timestamp), i.e. someone forgot `./build.sh`.

`tests/perf.js` checks the performance budget on a first visit: time to playable (≤ 2 s), the worst ground-chunk generation (≤ 16 ms, one frame) and the worst zone build (≤ 150 ms). `--cpu 4` emulates a slower device. Frame times are printed for reference only, because headless Chromium draws the canvas on the CPU. The same counters are in the in-game FPS overlay (Settings → «Счётчик FPS»).

CI (`.github/workflows/ci.yml`) runs all of this on every push, plus a compile check of `mods/ae.d.ts`.

`selftest.html` (open from the dev server) runs the static checks: files parse, versions agree, every mod is wired into `index.html` and `sw.js`.
