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

It exits with code 1 if a check fails.

`selftest.html` (open from the dev server) runs the static checks: files parse, versions agree, every mod is wired into `index.html` and `sw.js`.
