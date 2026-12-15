# Graph Report - Game  (2026-12-15)

## Corpus Check
- 5 files · ~3,150 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 171 nodes · 425 edges · 11 communities (10 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `011ef58d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- sfx
- manifest.json
- shadowE
- render
- shade
- qcur
- game.js
- drawObj
- genZone
- Aethernfall 4.0
- sw.js

## God Nodes (most connected - your core abstractions)
1. `sfx()` - 20 edges
2. `shadowE()` - 14 edges
3. `genZone()` - 13 edges
4. `qcur()` - 13 edges
5. `render()` - 12 edges
6. `boot()` - 12 edges
7. `drawObj()` - 11 edges
8. `hurtPlayer()` - 10 edges
9. `updEnemies()` - 10 edges
10. `loop()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `drawNode()` --calls--> `rng()`  [EXTRACTED]
  game.js → game.js  _Bridges community 8 → community 7_
- `render()` --calls--> `h2()`  [EXTRACTED]
  game.js → game.js  _Bridges community 8 → community 3_
- `buildMinimapBg()` --calls--> `rgba()`  [EXTRACTED]
  game.js → game.js  _Bridges community 3 → community 5_
- `drawNode()` --calls--> `rgba()`  [EXTRACTED]
  game.js → game.js  _Bridges community 3 → community 7_
- `pillar()` --calls--> `rgba()`  [EXTRACTED]
  game.js → game.js  _Bridges community 3 → community 4_

## Import Cycles
- None detected.

## Communities (11 total, 1 thin omitted)

### Community 0 - "sfx"
Cohesion: 0.11
Nodes (41): addText(), aggro(), attack(), btnFlash(), burst(), closeSheet(), collect(), collide() (+33 more)

### Community 1 - "manifest.json"
Cohesion: 0.15
Nodes (12): background_color, description, display, display_override, icons, id, name, scope (+4 more)

### Community 2 - "shadowE"
Cohesion: 0.17
Nodes (13): blob(), bush(), dead(), herb(), monolith(), obsidian(), ore(), pine() (+5 more)

### Community 3 - "render"
Cohesion: 0.23
Nodes (12): addLight(), drawAtmo(), drawPointer(), drawTele(), drawTexts(), emissive(), glow(), glowSpr() (+4 more)

### Community 4 - "shade"
Cohesion: 0.67
Nodes (3): drawPortalBase(), pillar(), shade()

### Community 5 - "qcur"
Cohesion: 0.10
Nodes (30): advance(), applyQuality(), boot(), buildMinimapBg(), drawMinimap(), enterZone(), go(), initAtmo() (+22 more)

### Community 6 - "game.js"
Cohesion: 0.13
Nodes (6): bagHTML(), closeDialog(), openSheet(), renderSheet(), resetJoy(), setHTML()

### Community 7 - "drawObj"
Cohesion: 0.18
Nodes (20): blit(), deathFade(), drawEmber(), drawEnemy(), drawFireBase(), drawGolem(), drawImp(), drawNode() (+12 more)

### Community 8 - "genZone"
Cohesion: 0.18
Nodes (13): addProp(), buildRoads(), chunk(), genZone(), h2(), inPond(), nearProp(), paintGround() (+5 more)

### Community 9 - "Aethernfall 4.0"
Cohesion: 0.40
Nodes (4): Aethernfall 4.0, Как играть, Мир, Техника

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `sfx()` connect `sfx` to `qcur`, `game.js`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `sfx` be split into smaller, more focused modules?**
  _Cohesion score 0.10853658536585366 - nodes in this community are weakly interconnected._
- **Why does `shadowE()` connect `shadowE` to `render`, `shade`, `game.js`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Should `qcur` be split into smaller, more focused modules?**
  _Cohesion score 0.10344827586206896 - nodes in this community are weakly interconnected._
- **Why does `genZone()` connect `genZone` to `sfx`, `qcur`, `game.js`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Should `game.js` be split into smaller, more focused modules?**
  _Cohesion score 0.13450292397660818 - nodes in this community are weakly interconnected._