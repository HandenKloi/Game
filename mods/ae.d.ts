// Type declarations for the Aethernfall mod API (globalThis.AE). Documentation: mods/API.md.
// Editor support only — the game itself is plain JavaScript and loads no TypeScript.
// In a mod file add at the top:   /// <reference path="./ae.d.ts" />   and optionally   // @ts-check

declare namespace AE {
  type Ctx = CanvasRenderingContext2D;
  type ZoneId = 'mistwood' | 'stonevale' | 'ashfield' | 'frostpass' | (string & {});
  type GlowColor = 'warm' | 'fire' | 'cool' | 'lava' | 'green' | 'white' | 'violet' | 'red' | 'gold' | (string & {});
  type Sfx = 'swing' | 'hit' | 'kill' | 'hurt' | 'dodge' | 'coin' | 'pick' | 'lvl' | 'quest' | 'spin' | 'spark' | 'slam'
    | 'perfect' | 'portal' | 'shot' | 'fire' | 'death' | 'potion' | 'deny' | 'boss' | 'metal' | 'draw';
  type CaptureInput = 'tap' | 'attack' | 'dodge' | 's1' | 's2' | 's3' | 'pot' | 'use' | 'cancel';
  type Vis = (x: number, y: number, pad?: number) => boolean;

  interface Point { x: number; y: number }

  /** The player. `inv` holds base resources and every registered mod item. */
  interface Player extends Point {
    hp: number; level: number; xp: number; gold: number; pot: number; sword: number; armor: number;
    inv: Record<string, number>; dead: boolean; face: number; dir: number; vx: number; vy: number;
  }

  interface Pond extends Point { rx: number; ry: number; lava?: boolean }
  interface Zone {
    name: string; i: number; seed: number; next: ZoneId;
    camp: Point; npc: Point & { name: string }; portal: Point;
    ponds: Pond[]; roads: Array<Array<[number, number]>>;
    pal: { ground: string; hi: string; lo: string; path: string; water: string; tree: string[]; rock: string[]; accent: string };
    [k: string]: any;
  }

  interface Enemy extends Point {
    type: string; hp: number; max: number; dmg: number; dead: boolean; boss?: boolean; elite?: boolean;
    st: string; d: Record<string, any>; [k: string]: any;
  }

  /** A pickup lying on the ground (or a stand-in when the bag draws an item icon). */
  interface Pickup extends Point { kind: string; z: number; t: number; ph: number; n: number }

  interface ItemDef {
    name: string; color: string; price?: number; desc?: string;
    /** Draws the item centred at the origin (ground pickup and bag icon). */
    drawPick?(ctx: Ctx, pick: Pickup): void;
  }

  interface Choice { label: string; act?(): void; keep?: boolean; disabled?: boolean }

  interface Panel {
    title?: string;
    html(): string;
    /** Return false to skip the re-render after this click. */
    click?(button: HTMLButtonElement, event: MouseEvent): boolean | void;
    close?(): void;
  }

  interface Tab {
    id: string; label: string;
    html(): string;
    /** Return false to skip the re-render after this click. */
    click?(button: HTMLButtonElement, event: MouseEvent): boolean | void;
  }

  /** An object pushed from `draw(push)`; depth-sorted by world y. ctx is in world space, saved/restored for you. */
  interface WorldObject extends Point { draw(ctx: Ctx, o: this): void; [k: string]: unknown }

  type Cand = (obj: Point, radius: number, label: string, act: (obj: any) => void, priority?: number) => void;

  /** A mod: an object passed to `AE.register`. Every hook is optional. */
  interface Mod {
    /** Key of the mod's data in the save (`mods[id]`). */
    id: string;
    /** Shown in Settings → «Моды» and in error toasts. */
    name?: string;
    /** Version of the format `save()` returns (integer, default 1). */
    version?: number;
    /** Runs before `load` when the stored version is lower than `version`. */
    migrate?(data: any, fromVersion: number): any;

    init?(G: Api): void;
    load?(data: any): void;
    save?(): unknown;
    zone?(zoneId: ZoneId): void;
    ready?(): void;
    update?(dt: number): void;
    ground?(ctx: Ctx, vis: Vis): void;
    draw?(push: (o: WorldObject) => void, vis: Vis): void;
    lights?(addLight: (x: number, y: number, r: number, color: string, a: number) => void): void;
    emissive?(ctx: Ctx, vis: Vis): void;
    overlay?(ctx: Ctx, W: number, H: number): void;
    interact?(cand: Cand): void;
    minimap?(dot: (x: number, y: number, r: number, color: string, pinToEdge?: boolean) => void): void;
    kill?(enemy: Enemy): void;
    collect?(kind: string, n: number): void;
    advance?(zoneId: ZoneId, step: number): void;
    die?(): void;
    npcChoices?(zoneId: ZoneId): Choice[];
    /** Combat events. src: 'swing1'..'swing3', 's1', 's2', 's3', or a mod's own tag (shots carry .src). */
    hit?(enemy: Enemy, amount: number, crit: boolean, src: string): void;
    hurt?(amount: number, src: any): void;
    perfect?(): void; dodge?(): void;
    skill?(key: 's1' | 's2' | 's3'): void;
    /** Dungeon events: 'floor' (n), 'clear' (zoneId), 'rguard' (a Rift guardian, zoneId), 'exit' (zoneId). */
    delve?(event: 'floor' | 'clear' | 'rguard' | 'exit' | 'secret' | 'oath' | 'runes', arg: number | ZoneId): void;
    /** A dungeon chest opened; tier 0 room, 1 arena, 2 guardian. */
    chest?(chest: Point & { tier: number }): void;
    /** Signals from other mods sent with `G.emit('onName', ...)`; the world mod sends `onWorldEvent('inv' | 'star' | 'thief' | 'car')` when an event is won. */
    onWorldEvent?(kind: 'inv' | 'star' | 'thief' | 'car'): void;
    [signal: `on${string}`]: ((...args: any[]) => void) | undefined;
    /** Below ground world hooks (zone, update, draw, interact, minimap...) are skipped unless the mod opts in: true for all, or a list of hook names. */
    dungeon?: true | string[];
    filters?: Partial<{
      maxHp(v: number): number; dmg(v: number): number; armor(v: number): number; speed(v: number): number;
      crit(v: number): number; gold(v: number): number; xp(v: number): number; ambient(hex: string): string;
      /** Crit damage multiplier (base 1.8). */ critMul(v: number): number;
      /** Damage against one enemy before the crit roll. */ dmgVs(v: number, enemy: Enemy, src: string): number;
      /** Damage the player takes after armor. */ taken(v: number, src: any): number;
      /** Called when hp would drop to 0 (v = 0): return hp > 0 to survive. */ lethal(v: number): number;
      /** Skill cooldown multiplier (clamped 0.3..2). */ cd(v: number, key: string): number;
      stRegen(v: number): number; regen(v: number): number;
    }>;

    /** Set by the core: ms per frame (FPS overlay), budget throttling and the disabled flag. */
    readonly avg?: number; readonly half?: boolean; readonly off?: boolean;
  }

  interface ModError { n: number; off: boolean; last: string }

  interface Api {
    // live state (getters)
    readonly P: Player; readonly time: number; readonly zoneId: ZoneId; readonly Z: Zone; readonly cycle: number;
    readonly camp: { fire: Point; tent: Point; [k: string]: unknown };
    readonly enemies: Enemy[]; readonly nodes: Array<Point & { type: string; alive: boolean }>; readonly props: Array<Point & { type: string; cr?: number; s?: number; [k: string]: any }>;
    readonly cam: Point; readonly paused: boolean; readonly W: number; readonly H: number; readonly Zm: number;
    readonly useTarget: { o: Point; label: string; type: string } | null;
    readonly booted: boolean; readonly questStep: any; readonly qs: Record<string, { s: number; c: number }>;
    readonly sheetOpen: boolean; readonly captured: boolean;
    readonly modErrors: Record<string, ModError>;

    // tables and constants
    ZONES: Record<string, Zone>; ET: Record<string, any>; NODE: Record<string, ItemDef>; SK: Record<string, any>; LOOK: Record<string, any>;
    ITEM: Record<string, ItemDef>; GLOW: Record<string, string>;
    readonly ISO: number; readonly TAU: number; readonly WW: number; readonly WH: number;

    // math
    clamp(v: number, a: number, b: number): number; lerp(a: number, b: number, t: number): number;
    hyp(...v: number[]): number; rnd(): number; rng(seed: number): () => number; h2(x: number, y: number, s: number): number;
    rgba(hex: string, a: number): string; shade(hex: string, k: number): string; easeOut(t: number): number; angDiff(a: number, b: number): number;

    // stats (filters applied)
    maxHp(): number; pDmg(): number; armorRed(): number;

    // mods, items, UI
    register(m: Mod): void;
    registerItem(kind: string, def: Partial<ItemDef> & { name: string }): void;
    addTab(t: Tab): void;
    openSheet(tabId?: string): void; closeSheet(): void; openPanel(p: Panel): void; renderSheet(): void;
    dialog(name: string, text: string, choices?: Choice[], okLabel?: string): void; closeDialog(): void;
    capture(fn: ((input: CaptureInput) => void) | null): void;
    toast(text: string): void; addText(x: number, y: number, text: string, color?: string, size?: number): void;
    sfx(name: Sfx): void;
    /** Play one CC0 sample from a set (see SAMP in game.js / assets/audio/sfx); false if sound is off or not loaded yet. */
    sample(set: 'swing' | 'hit' | 'metal' | 'slam' | 'coin' | 'cloth' | 'pick' | 'potion' | 'magic' | 'spell' | 'bell' | 'gong' | 'ring' | 'click' | 'unsheathe' | 'step' | 'boss' | 'growl' | 'splash' | 'plop' | 'wood', vol?: number, rate?: number): boolean;
    /** Target level 0..1 of a looping ambience ('fire' | 'rain'); call every frame, it ramps smoothly. */
    amb(name: 'fire' | 'rain', level: number): void;
    play(fn: (tone: (f1: number, f2: number, dur: number, type?: OscillatorType, vol?: number, delay?: number) => void,
              noise: (dur: number, freq: number, q: number, vol?: number, delay?: number) => void) => void): void;

    // effects and drawing
    burst(x: number, y: number, color: GlowColor, n: number, speed: number, add?: boolean, size?: number, z?: number): void;
    part(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, add?: boolean, z?: number, vz?: number, grav?: number): void;
    glow(x: number, yScreen: number, r: number, color: GlowColor, alpha: number): void;
    glowSpr(color: GlowColor): HTMLCanvasElement;
    addLight(x: number, y: number, r: number, color: string, a: number): void;
    shake(v: number): void;
    humanoid(o: Point & { face: number; moving: boolean; phase: number; flash: number }, look: any, weaponAngle?: number): void;
    shadowC(rx: number, ry: number, alpha?: number): void;
    sprite(key: string, d: { w: number; h: number; ax: number; ay: number }, draw: (g: Ctx) => void, fin?: 1 | 2): any;
    blit(s: any, x: number, y: number, k?: number): void;

    // progress and inventory ('gold' and 'pot' work everywhere a kind is taken)
    gainXP(n: number): void; save(): void; saveNow(): void; updateObj(force?: boolean): void;
    has(kind: string, n?: number): boolean; count(kind: string): number;
    give(kind: string, n?: number, quiet?: boolean): void; take(kind: string, n?: number): boolean;
    itemName(kind: string): string; heal(n: number): void;
    drop(kind: string, n: number, x: number, y: number): void;
    spawnEnemy(type: string, x: number, y: number, packId: string): Enemy;

    // combat (filters and hooks run inside)
    /** Damage an enemy; returns the amount dealt (0 if already dead). Kills it at 0 hp. */
    hitEnemy(e: Enemy, base: number, knockback: number, angle: number, stagger?: boolean, src?: string): number;
    hurtPlayer(dmg: number, src?: any, heavy?: boolean): void;
    chill(): void; shockwave(x: number, y: number, r: number): void;
    ring(x: number, y: number, r: number, color?: GlowColor, life?: number): void;
    /** Live projectile list: push {x,y,z,vx,vy,r,dmg,life,hostile,kind,hit:[],pierce,a,src}. */
    readonly shots: any[];

    // dungeons
    /** null on the surface; floor, floors, name and done below ground. */
    readonly dungeon: { zone: ZoneId; floor: number; floors: number; name: string; done: boolean; rift: boolean; aff: string[] } | null;
    readonly dgs: Record<string, { best: number; clears: number; deep?: number; sec?: number; oath?: number; runes?: number }>;
    /** True for a wall or a locked door below ground; always false on the surface. */
    solidAt(x: number, y: number): boolean;
    /** Draws the heroine as she looks now (gear included) into a canvas: the hero tab portrait. */
    portrait(canvas: HTMLCanvasElement): void;
    readonly RUNES: Record<'s1' | 's2' | 's3' | 'a1' | 'a2' | 'a3', { n: string; d: string; lvl?: number }[]>;
    runeOf(k: 's1' | 's2' | 's3' | 'a1' | 'a2' | 'a3'): number;
    setRune(k: 's1' | 's2' | 's3' | 'a1' | 'a2' | 'a3', i: number): boolean;
    /** The alternate skill of each slot. */
    readonly ALT: Record<'s1' | 's2' | 's3', 'a1' | 'a2' | 'a3'>;
    /** The skill id a slot holds now. */
    skillOf(k: 's1' | 's2' | 's3' | 'pot'): 's1' | 's2' | 's3' | 'pot' | 'a1' | 'a2' | 'a3';
    /** Wear the alternate skill of a slot (true) or its base one (false); false if the alternate is still locked. */
    setAlt(k: 's1' | 's2' | 's3', on: boolean): boolean;
    /** Sets an enemy alight for 3 s: half of dps every 0.5 s. */
    ignite(e: any, dps: number): void;
    /** Calls the hook `n` on every mod that has it. Only names that start with "on" and a capital letter, so a mod can't fire core hooks. */
    emit(n: `on${string}`, ...args: any[]): void;
    /** Draws a wolf with the core art; see API.md for the fields. */
    drawWolf(o: any): void;

    // collision and placement
    addCollider(x: number, y: number, r: number): Point;
    freeSpot(x: number, y: number, pad?: number): boolean;
    inPond(x: number, y: number, pad?: number): boolean;
    roadDist(x: number, y: number): number;
  }
}

declare var AE: AE.Api;
