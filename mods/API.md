# Aethernfall mod API

The core is `game.js`, the engine plus three zones. Content mods live in `mods/<id>.js`.

- **Dev:** `index.html` loads each mod as its own `<script defer>` after `game.js`.
- **Production:** `build.sh` concatenates the core and the mods, in the order economy, quests, life, fun, into one minified file.
- **Shape:** each mod is a self-contained IIFE that calls `AE.register(mod)`.
- **Isolation:** mods must never touch other files, and must not depend on load order or on another mod being present. Check `AE.ITEM.someKind` before using another mod's item.

```js
(()=>{'use strict';
const G=globalThis.AE; if(!G) return;
const M={id:'economy', name:'Торговля и ремесло', version:1, /* hooks below */};
G.register(M);
})();
```

## Coordinates and drawing

- **World.** The world is `x∈[0,WW=2800]`, `y∈[0,WH=1800]`, with `G.ISO=0.8` vertical squash. A world point is drawn at `(x, y*ISO)` in the world transform the core sets up. Height above ground is subtracted: `y*ISO - z`.
- **Depth.** Objects are depth-sorted by world `y`.
- **Scale.** Actors are about 60 px tall and the player radius is 14. The camera shows roughly 640×(640/aspect) world px.
- **`G.humanoid(o, look, weaponAngle)`.** Draws a person at `o.x,o.y`. `o` needs `{x,y,face:±1,moving:bool,phase:number,flash:0}`. Advance `phase += speed*dt*.055` while walking.
  - `look` takes `{cloak,cloak2,tunic,hood?,skin?,belt?,leg?,horns?,s?(scale),w?:'sword'|'bow'|'staff'|'axe'|'club',orb?}`.
  - `G.LOOK` has presets: `raider`, `archer`, `brute`, `player`.
  - Use a `weaponAngle` of about `.9` when idle.
- **`G.shadowC(rx,ry,alpha)`.** Draws an ellipse shadow at the current origin.
- **`G.sprite(key, {w,h,ax,ay}, g=>draw(g), fin?)`.** Returns a cached prerendered sprite. `ax/ay` is the anchor, i.e. the feet. Pass `fin=2` to give art that bakes its own shadow the same outline, soft light and ambient occlusion as core props (done once at cache time; skipped on the low quality tier).
  - Draw it with `G.blit(spr, x, y*ISO, scale)`.
  - Prefix keys with your mod id and `G.zoneId`.
  - The cache is cleared on zone change and resize, so call `sprite()` every frame; it is cheap.
- **Glow.** `G.glow(x, yScreen, r, color, alpha)` draws an additive glow sprite; use it only inside the `emissive` hook. `color` is a key of `G.GLOW` (`warm fire cool lava green white violet red gold`) or a hex.
- **Light.** `addLight(x, y, r, color, a)` adds light to the multiply light map. It is given to you inside the `lights` hook.
- **Look.** Muted palette, dark fantasy, flat shapes plus soft shadows, the same style as the core. No emoji anywhere, text is Russian.
- **Performance.** Target 60 fps on an iPhone.
  - Keep per-frame allocations low.
  - Cull with `vis(x,y)`, which is passed to the draw hooks.
  - Prefer sprites to complex paths for anything static.
  - Keep at most around 40 extra animated actors per zone.

## Types

`mods/ae.d.ts` declares the whole API (`AE.Api`, `AE.Mod`, hooks, items, panels). It is for editor support only; nothing loads it at runtime.
Add `/// <reference path="./ae.d.ts" />` at the top of a mod and, if you like, `// @ts-check`. CI checks that the declarations compile.

## Identity, save versions, errors and frame budget

- `id` (required) — key of the mod's data in the save (`mods[id]`).
- `name` — shown to the player in Settings → «Моды» and in error toasts. Defaults to `id`.
- `version` (integer, default 1) — version of the format your `save()` returns. The core stores it in `modv[id]` next to the save.
  Raise it when the format changes and add `migrate(data, fromVersion)` → new data; it runs before `load()` when the stored version is lower.
  A save from a newer version is passed to `load()` as is (with a console warning), so `load()` must still validate its input.
- **Errors:** every hook, filter, tab and world-object `draw` call is wrapped. Failures are counted in `AE.modErrors[id]` (`{n, off, last}`) and shown in Settings.
  Three failures in a row of the same hook disable the mod until the next launch: its hooks, filters, tabs and objects stop, its data is snapshotted and kept in the save.
- **Frame budget:** the core times each mod's hooks (`m.avg`, ms per frame; visible in the FPS overlay). If a mod stays above 1 ms per frame for 3 s while the frame rate is below 90% of the target, its `update(dt)` runs every other step with the summed `dt` until the frame rate recovers for 10 s. Keep `update` framerate-independent.

## Hooks (all optional methods on your mod object)

| hook | when |
|---|---|
| `init(G)` | once, on register |
| `load(data)` | once, after init, with whatever your `save()` returned last session (or `undefined`) |
| `save()` → JSON-able | whenever the core saves |
| `migrate(data, from)` → data | before `load`, when the saved `version` is lower than the mod's |
| `zone(zoneId)` | after every zone (re)generation, including the first. Spawn your per-zone objects here. Colliders must be re-added here |
| `ready()` | once, after the first zone is built |
| `update(dt)` | each fixed step while not paused (dt ≈ 1/60) |
| `ground(ctx, vis)` | world transform, drawn after the ground and before the depth-sorted objects (decals, ripples) |
| `draw(push, vis)` | each frame: `push({x, y, draw(ctx,o){...}})` adds depth-sorted world objects. Inside `draw`, ctx is in world space and saved/restored for you |
| `lights(addLight)` | add lights for the light map |
| `emissive(ctx, vis)` | additive (`lighter`) pass after lighting, for glows, sparkles and fire |
| `overlay(ctx, W, H)` | screen space (CSS px), after the HUD pointer. Use it for minigame UI |
| `interact(cand)` | call `cand(obj, radius, 'Label', act(obj), priority=0)` for each interactable. The nearest one wins and gets the gold "use" button with that label. Highlight it when `G.useTarget && G.useTarget.o===obj` |
| `minimap(dot)` | `dot(x, y, radius, color, pinToEdge)` |
| `kill(enemy)` | enemy died (`e.type`, `e.boss`, `e.x/y`, `e.d` = ET row) |
| `collect(kind, n)` | the player picked up a drop (`'gold'`, `'pot'`, `'herb'`, `'wood'`, `'ore'` or a mod item) |
| `advance(zoneId, step)` | a main-quest step advanced |
| `die()` | the player died |
| `npcChoices(zoneId)` → `[{label, act(), keep?, disabled?}]` | extra buttons in the main zone NPC's dialog |
| `hit(enemy, amount, crit, src)` | the player damaged an enemy. `src` is `'swing1'..'swing3'`, `'s1'`, `'s2'`, `'s3'` or a shot's `.src`. Your own follow-up damage should pass its own tag and skip it here, or procs loop |
| `hurt(amount, src)` | the player took damage; `src` is the enemy (`src.dk==='enemy'`), a shot or `null` |
| `perfect()` / `dodge()` | a perfect dodge / any dodge |
| `skill(key)` | a skill fired (`'s1'`, `'s2'`, `'s3'`) |
| `delve(event, arg)` | dungeon events: `'floor'` (floor number), `'clear'`, `'rguard'` (a Rift guardian, every fifth floor past the third), `'exit'` (zone id), and since 5.9 `'secret'` (a vault wall broken), `'oath'` (a blood altar's three waves survived) and `'runes'` (a rune puzzle solved), each with the zone id |
| `chest(o)` | a dungeon chest opened: `{x, y, tier}` (0 room, 1 arena, 2 guardian) |
| `onName(...)` | any hook whose name starts with `on` and a capital letter is a signal from another mod, sent with `G.emit('onName', ...)`. The world mod sends `onWorldEvent(kind)` (`'inv' 'star' 'thief' 'car'`) when an event is won (5.4) |
| `filters: {name: (value)=>value}` | stat pipelines: `maxHp`, `dmg`, `armor` (0–0.75 reduction), `speed` (multiplier, base 1), `crit` (chance, base .1), `gold` (per-pickup amount), `xp` (per-gain amount), `ambient` (light-map ambient hex colour), `critMul` (base 1.8), `dmgVs(v, enemy, src)` (damage against one enemy), `taken(v, src)` (damage the player takes, after armor), `lethal(0)` (return hp > 0 to survive a killing blow; the first mod that does wins), `cd(v, key)` (cooldown multiplier, clamped 0.3–2), `stRegen` and `regen` (multipliers of stamina and out-of-combat health regen) |

### Dungeons and your mod

Below ground the overworld is kept in a snapshot and your mod's objects aren't there. The core skips your **world hooks** (`zone ready update ground draw lights emissive overlay interact minimap npcChoices`) while `G.dungeon` is set, unless you opt in: `dungeon: true` (all of them) or `dungeon: ['update','overlay']` (just those). Everything else (`save`, `kill`, `hit`, `hurt`, `chest`, `delve`, filters except `ambient`) keeps running. `G.solidAt(x, y)` tells walls and locked doors apart from floor. When the player comes back up, nothing is regenerated and `zone` is not called again.

## State and helpers on `G` (= `globalThis.AE`)

- **Getters:**
  - Player state `P`: `x y hp level gold inv pot sword armor dead face dir`; `P.inv` is `{herb,wood,ore,...mod items}`.
  - World and session: `time zoneId Z cycle camp enemies nodes props cam paused W H useTarget questStep`.
  - Camp layout: `camp.fire/tent` sit near `Z.camp`. The main NPC is at `Z.npc` and the portal at `Z.portal`. `Z.ponds` is `[{x,y,rx,ry,lava?}]` and `Z.roads` is a list of polylines. `Z.pal` is the zone palette: `ground hi lo path water tree[3] rock[3] accent`.
- **Tables:** `ZONES ET NODE SK LOOK ITEM GLOW ISO TAU WW WH`.
- **Math:** `clamp lerp hyp rnd rng(seed)->fn h2(x,y,s) rgba(hex,a) shade(hex,k) easeOut angDiff`.
- **Stats:** `maxHp() pDmg() armorRed()` include the filters.
- **Items and gold:**
  - `G.registerItem(kind, {name, color, price, desc, drawPick?(ctx,pick)})` (`pick` is the pickup `{kind,x,y,z,t,ph,n}`; draw centred at the origin). Any registered kind can sit in `P.inv`, shows up in the bag, and can be dropped and picked up. `price` is the sell value at the trader.
  - `has(kind,n)`, `count(kind)`, `give(kind,n,quiet)` and `take(kind,n)`→bool all work with `'gold'`, `'pot'` and inventory kinds. `itemName(kind)` returns the display name.
  - `drop(kind, n, x, y)` spawns a bouncing pickup.
- **Feedback:** `toast(text)`, `addText(x, y, text, color, size)` (world, floats up), `sfx(name)`, `sample(set, vol?, rate?)` (a CC0 sample, returns `false` if sound is off or still loading, so `G.sample(...)||G.play(...)` falls back to synth), `amb(name, level)` (looping ambience target, call each frame) and `burst(x, y, color, n, speed)`.
  - `sfx` names: `swing hit kill hurt dodge coin pick lvl quest spin spark slam perfect portal shot fire death potion deny boss`.
  - `G.play((tone,noise)=>{ tone(f1,f2,dur,type,vol,delay); noise(dur,freq,q,vol,delay) })` makes a custom synth sound. It is safe when muted.
- **Combat:** `hitEnemy(e, base, knockback, angle, stagger?, src?)` runs `dmgVs`, the crit roll and the `hit` hook, and kills at 0 hp. `hurtPlayer(dmg, src?, heavy?)` respects dodge frames, armor and `taken`/`lethal`. `chill()` slows the player, `shockwave(x, y, r)` pushes enemies, `ring(x, y, r, color, life)` draws an expanding ring, `shots` is the live projectile list.
- **Progress:** `gainXP(n)`, `heal(n)`, `save()` (debounced), `spawnEnemy(type, x, y, packId)` (use a unique packId string; the returned enemy can be modified, e.g. `e.hp=e.max*=2; e.elite=true`).
- **Collision:**
  - `addCollider(x, y, r)` makes a solid circle for the player. Add it in `zone()`.
  - `freeSpot(x, y, pad)` is true when not in a pond, not near a prop and inside the world.
  - `inPond(x, y, pad)` and `roadDist(x, y)` are also available.
- **UI:**
  - `G.dialog(name, text, choices=[{label, act(), keep?, disabled?}], okLabel?)` shows the bottom dialog and pauses the game. A choice closes the dialog unless `keep:true`. `act` may open another dialog or a panel. `G.closeDialog()` closes it.
  - `G.openPanel({title, html()=>string, click(button, event)=>false|void, close?()})` opens a modal card and pauses the game.
    - `html()` is re-rendered after every click unless `click` returns `false`.
    - Put state on `data-*` attributes of buttons.
    - `G.closeSheet()` closes it.
  - `G.addTab({id, label, html(), click(button,event)})` adds a tab to the menu sheet, between the core tabs "Сумка" and "Настройки". `G.openSheet(tabId)` opens the sheet on that tab.
  - CSS classes you can reuse inside panels and tabs:
    - `.row`: a 2-col grid with `<div><b>title</b><small>sub</small></div><button>`. Put `<div class="cost">...</div>` after the button; a disabled button greys out.
    - `.cost .no` (red, unaffordable), `.inv` (a wrap of `<span><i class="dot" style="background:#hex"></i>Name<b>n</b></span>`), `.stats`, `.set`, `.seg`, `.wide`, `.foot`.
    - For extra CSS, inject one `<style>` in `init`. Prefix every class with your mod id, e.g. `.ec-...`.
  - `G.capture(fn|null)` is minigame input mode. While set, the player can't move, and every tap on the screen, action button or key arrives as `fn(kind)`: `'tap'` (screen), `'attack'`, `'dodge'`, `'s1'`, `'s2'`, `'s3'`, `'pot'`, `'use'` or `'cancel'` (Esc). Always release it with `G.capture(null)`, also on `die()` and on `zone()`.

### The heroine's look
`G.LOOK.player` is the heroine's look and `G.portrait(canvas)` draws her into any canvas. Optional gear fields (the hero mod sets them from equipped items): `helm {k:1..4, c, t}`, `armor {c, t, pl, core}`, `boots {c, t}`, `blade {c, len, guard, wide, rune, glow}`. Colours are `#rrggbb`. Setting a field to `null` takes the piece off.

## Camp layout and reserved spots

Let `s = Math.sign(Z.npc.x - Z.camp.x)` (the side the main NPC stands on) and `C = Z.camp`. The core occupies:

- tent at `C+(-40,-40)`;
- fire at `C+(38,12)`;
- main NPC on side `s`;
- player spawn at `C+(70,60)`.

Props are cleared within 240 px of the camp. Reserved spots:

- **economy:** trader stall at `C + (-s*175, 55)`.
- **quests:** quest board at `C + (s*20, -150)`.
- **fun:** gambler at `C + (s*125, 145)`. Fishing happens at the pond shores and the trial stone sits elsewhere on the map.
- **life:** villagers wander and work in the ring 150–420 px around the camp, keep 70 px away from the other reserved spots, and may sit at the fire. Wildlife lives out in the wild.

## Item kinds (shared namespace; only the owner registers them)

- **economy:**
  - materials `pelt cloth feather core shard horn`;
  - trade goods `spice silk salt`;
  - consumables `elixir_str elixir_def elixir_spd meal`;
  - `bait`.
- **fun:** `fish_perch fish_trout fish_pike fish_eel fish_gold fish_ember`, and `map` (treasure map).
- **life:** `meat`.
- **hero:** `essence` (from salvaged gear). Gear itself lives in the hero mod's own save, not in `P.inv`.
- **story:** `aeth_mistwood aeth_stonevale aeth_ashfield aeth_frostpass` (shards of Aethern, one per zone boss, no price).
- **quests:** none (rewards gold, xp, potions and base items, plus other mods' items if `G.ITEM[k]` exists).

Base items: `herb wood ore` (core). `gold` and `pot` are special.

## Testing

Serve the repo root with `python3 -m http.server <port>` and drive it with Playwright, which is installed globally (`require('playwright')`). Debug helpers live on `globalThis.__AE`: `go(zoneId)`, `tp(x,y)`, `P`, `setStep(n)`, `advance()`, `travel()`, `exportCode()`, `checkUpdate()`. Clear the save first with `localStorage.clear()`.

The repo's own end-to-end test is `tests/smoke.js` (see `tests/README.md`); run it against the dev tree and the `docs/` build before shipping a mod.

The game must show zero console errors.

## Rift and runes (5.1)
- `G.dungeon.rift` is true below the third floor. `G.dungeon.aff` lists the floor's affix keys: `swift stone fury horde traps greed`. `G.dgs[zone].deep` is the record depth; `sec`, `oath` and `runes` count vaults opened, oaths kept and puzzles solved (5.9).
- `G.RUNES[k]` is the list of forms of skill `k` (`s1`, `s2`, `s3`): `{n, d, lvl?}`. `G.runeOf(k)` returns the worn index (0 while the chosen one is locked). `G.setRune(k, i)` returns false for a rune above the hero's level.
- `G.SK` lists skills by id (`s1`–`s3`, `pot` and the alternates `a1`–`a3` from 5.8, which carry `alt`: their slot). `G.ALT[slot]` is the alternate of a slot, `G.skillOf(slot)` the id the slot holds now, and `G.setAlt(slot, on)` wears the alternate (or the base skill); it returns false while the alternate is locked. Alternates hit with their slot's source (`'s1'`…`'s3'`), so `hit` and `filters` see them as that slot. `G.runeOf`/`G.setRune` take skill ids, alternates included.
- `G.ignite(e, dps)` sets an enemy alight for 3 s: half of `dps` every 0.5 s, shown with flames (5.2).
- `G.emit(name, ...args)` sends a signal to every mod that has the hook `name` (5.4). Only names like `onSomething` pass, so core hooks can't be fired this way.
- `G.drawWolf(o)` draws a wolf with the core art (5.3). `o` needs `x y face phase moving st t windT flash dead boss` and `d:{s, fur, dark, eye}`.
