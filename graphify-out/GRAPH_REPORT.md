# Graph Report - Game  (2026-12-15)

## Corpus Check
- 5 files · ~2,235 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 98 nodes · 254 edges · 11 communities (9 shown, 2 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9d5345ba`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- openMenu
- manifest.json
- update
- interact
- drawWorld
- firstPaint
- game.js
- shadowColor
- resetZone
- README.md
- sw.js

## God Nodes (most connected - your core abstractions)
1. `drawWorld()` - 21 edges
2. `screenPos()` - 17 edges
3. `interact()` - 11 edges
4. `firstPaint()` - 11 edges
5. `toast()` - 10 edges
6. `kill()` - 10 edges
7. `openMenu()` - 10 edges
8. `update()` - 10 edges
9. `clamp()` - 9 edges
10. `questState()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `applyGraphics()` --calls--> `clamp()`  [EXTRACTED]
  game.js → game.js  _Bridges community 2 → community 5_
- `dodge()` --calls--> `clamp()`  [EXTRACTED]
  game.js → game.js  _Bridges community 2 → community 0_
- `updateUI()` --calls--> `clamp()`  [EXTRACTED]
  game.js → game.js  _Bridges community 2 → community 3_
- `drawV27Labels()` --calls--> `dist()`  [EXTRACTED]
  game.js → game.js  _Bridges community 2 → community 4_
- `drawGround()` --calls--> `rng()`  [EXTRACTED]
  game.js → game.js  _Bridges community 8 → community 6_

## Import Cycles
- None detected.

## Communities (11 total, 2 thin omitted)

### Community 0 - "openMenu"
Cohesion: 0.23
Nodes (13): bindTap(), closeModal(), craft(), dodge(), gainXP(), openInventory(), openMenu(), openModal() (+5 more)

### Community 1 - "manifest.json"
Cohesion: 0.15
Nodes (12): background_color, description, display, display_override, icons, id, name, scope (+4 more)

### Community 2 - "update"
Cohesion: 0.29
Nodes (12): addFloatingText(), angleDiff(), attack(), burst(), clamp(), dist(), hitTarget(), load() (+4 more)

### Community 3 - "interact"
Cohesion: 0.36
Nodes (12): advanceQuest(), canUsePortal(), currentObjective(), interact(), kill(), nearbyInteraction(), quest(), questHint() (+4 more)

### Community 4 - "drawWorld"
Cohesion: 0.27
Nodes (12): drawCombatTelegraphs(), drawFloatingTexts(), drawLandmarks(), drawParticles(), drawPortal(), drawProjectiles(), drawV27Labels(), drawV30Atmosphere() (+4 more)

### Community 5 - "firstPaint"
Cohesion: 0.25
Nodes (11): applyGraphics(), boot(), drawMap(), effectiveRenderScale(), firstPaint(), hideLoading(), loadTextures(), refreshPerformanceMonitorVisibility() (+3 more)

### Community 6 - "game.js"
Cohesion: 0.28
Nodes (5): drawGround(), drawLoot(), moveJoy(), setJoystickFromPoint(), texturedRect()

### Community 7 - "shadowColor"
Cohesion: 0.29
Nodes (7): drawAmbient(), drawCamp(), drawEntity(), drawPlayer(), drawResource(), drawScout(), shadowColor()

### Community 8 - "resetZone"
Cohesion: 0.70
Nodes (5): addEnemy(), addResource(), makeAmbient(), resetZone(), rng()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `drawWorld()` connect `drawWorld` to `firstPaint`, `game.js`, `shadowColor`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Why does `screenPos()` connect `drawWorld` to `game.js`, `shadowColor`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Why does `toast()` connect `openMenu` to `update`, `interact`, `game.js`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._