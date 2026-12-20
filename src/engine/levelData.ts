import type {
  BiomeId,
  BossKind,
  Checkpoint,
  Collectible,
  FlowerPatch,
  Hazard,
  HazardKind,
  Platform,
  WorldProp,
} from '../types/game';

export const DEFAULT_WORLD_WIDTH = 5120;
export const GROUND_Y = 448; // Logical Y of the main grass meadow surface (on 540px logical height)

// Physics reachability limits derived from GameEngine (JUMP_VELOCITY = -660, GRAVITY = 1580, MAX_RUN_SPEED = 265)
const MIN_SURFACE_Y = 212;
const MAX_SURFACE_Y = 474;
const MAX_JUMP_CLIMB = 84; // Jump apex is ~138px; 84px leaves generous single-jump margin
const MAX_GAP_FLAT = 120;
const MAX_GAP_CLIMB = 92;
const SAFE_SPAWN_X = 200;
const SAFE_HAZARD_MIN_X = 480;

const SCENIC_BIOMES: readonly BiomeId[] = [
  'sunlit_meadow',
  'golden_sunset',
  'twilight_mist',
  'starlit_night',
];

export function pickBiomeForLevel(loopNumber: number): BiomeId {
  if (loopNumber % 5 === 0) return 'obsidian_storm';
  const cycle = Math.floor((loopNumber - 1) / 5);
  const posInCycle = (loopNumber - 1) % 5; // 0..3
  return SCENIC_BIOMES[(posInCycle + cycle) % SCENIC_BIOMES.length];
}

export function isBonusLevelNumber(loopNumber: number): boolean {
  return loopNumber >= 3 && loopNumber % 3 === 0 && loopNumber % 5 !== 0;
}

export function isBoltRivalLevel(loopNumber: number): boolean {
  return loopNumber === 4;
}

export function isFinalBossLevel(loopNumber: number): boolean {
  return loopNumber === 26;
}

export const BOSS_ROTATION: readonly BossKind[] = [
  'stone_golem',
  'crystal_archmage',
  'ember_wyvern',
  'storm_colossus',
  'shadow_reaper',
];

export const TRAINING_BOSS_ROTATION: readonly BossKind[] = [
  'stone_golem',
  'bolt',
  'crystal_archmage',
  'ember_wyvern',
  'storm_colossus',
  'shadow_reaper',
  'final_boss',
];

export function pickBossKindForLevel(loopNumber: number): BossKind {
  if (isFinalBossLevel(loopNumber)) return 'final_boss';
  const bossTier = Math.max(1, Math.floor(loopNumber / 5));
  return BOSS_ROTATION[(bossTier - 1) % BOSS_ROTATION.length];
}

export interface LevelBlueprint {
  biome: BiomeId;
  platforms: Platform[];
  collectibles: Collectible[];
  hazards: Hazard[];
  checkpoints: Checkpoint[];
  props: WorldProp[];
  flowers: FlowerPatch[];
  goalX: number;
  goalY: number;
  spawnX: number;
  spawnY: number;
  worldWidth: number;
  layoutSeed?: number;
  signature?: string;
  isBossLevel?: boolean;
  bossKind?: BossKind;
  isBonusLevel?: boolean;
  isTrainingLevel?: boolean;
  arenaMinX?: number;
  arenaMaxX?: number;
  bossSpawnX?: number;
  bossSpawnY?: number;
}

export function generateTrainingArena(): LevelBlueprint {
  const arenaW = 1180;
  const groundY = GROUND_Y;
  return {
    biome: 'sunlit_meadow',
    platforms: [
      {
        id: 'training_ground',
        x: 0,
        y: groundY,
        w: arenaW,
        h: 190,
        kind: 'ground',
      },
      {
        id: 'training_plat_left',
        x: 70,
        y: groundY - 148,
        w: 170,
        h: 32,
        kind: 'floating',
        oneWay: true,
      },
      {
        id: 'training_plat_right',
        x: 880,
        y: groundY - 148,
        w: 170,
        h: 32,
        kind: 'floating',
        oneWay: true,
      },
    ],
    collectibles: [],
    hazards: [],
    checkpoints: [],
    props: [
      { x: 95, y: groundY, kind: 'willow_tree', scale: 0.95 },
      { x: 340, y: groundY, kind: 'rune_pillar', scale: 0.9 },
      { x: 740, y: groundY, kind: 'rune_pillar', scale: 0.9 },
      { x: 990, y: groundY, kind: 'sanctuary_altar', scale: 1.0 },
      { x: 1090, y: groundY, kind: 'willow_tree', scale: 0.95 },
    ],
    flowers: [
      { x: 150, y: groundY, color: 'blue' },
      { x: 290, y: groundY, color: 'white' },
      { x: 410, y: groundY, color: 'gold' },
      { x: 640, y: groundY, color: 'blue' },
      { x: 820, y: groundY, color: 'white' },
      { x: 940, y: groundY, color: 'gold' },
    ],
    goalX: -9999,
    goalY: groundY,
    spawnX: 250,
    spawnY: groundY,
    worldWidth: arenaW,
    layoutSeed: 777,
    signature: 'TRAINING_ARENA',
    isBossLevel: true,
    isTrainingLevel: true,
    bossKind: 'stone_golem',
    arenaMinX: 120,
    arenaMaxX: arenaW - 120,
    bossSpawnX: 485,
    bossSpawnY: groundY,
  };
}

function createPrng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(randRange(rng, min, max + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle<T>(rng: () => number, arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function clampSurfaceY(y: number): number {
  return Math.max(MIN_SURFACE_Y, Math.min(MAX_SURFACE_Y, Math.round(y)));
}

function getPlatformExitY(p: Platform): number {
  if (p.kind === 'stairs') {
    return (p.stairDir ?? 'up') === 'up' ? p.y : p.y + p.h;
  }
  return p.y;
}

function getPlatformEntryY(p: Platform): number {
  if (p.kind === 'stairs') {
    return (p.stairDir ?? 'up') === 'up' ? p.y + p.h : p.y;
  }
  return p.y;
}

type SpawnStyle = 'meadow_grove' | 'stair_balcony' | 'stone_gate' | 'cliff_leap';
type EndStyle = 'sky_steps' | 'grand_stair' | 'descending_sanctuary' | 'arch_threshold';
type BossArenaLayout = 'classic_triad' | 'tiered_pyramid' | 'twin_towers' | 'asymmetric_ruins';

type SegmentArchetype =
  | 'stair_terrace'
  | 'floating_chain'
  | 'crouch_arch'
  | 'stepped_plateau'
  | 'twin_tiers'
  | 'sunken_basin'
  | 'sky_bridge'
  | 'ruin_colonnade'
  | 'zigzag_ascent'
  | 'double_arch_gauntlet'
  | 'split_courtyard'
  | 'cascading_falls';

const ALL_ARCHETYPES: readonly SegmentArchetype[] = [
  'stair_terrace',
  'floating_chain',
  'crouch_arch',
  'stepped_plateau',
  'twin_tiers',
  'sunken_basin',
  'sky_bridge',
  'ruin_colonnade',
  'zigzag_ascent',
  'double_arch_gauntlet',
  'split_courtyard',
  'cascading_falls',
];

const ALL_SPAWN_STYLES: readonly SpawnStyle[] = [
  'meadow_grove',
  'stair_balcony',
  'stone_gate',
  'cliff_leap',
];

const ALL_END_STYLES: readonly EndStyle[] = [
  'sky_steps',
  'grand_stair',
  'descending_sanctuary',
  'arch_threshold',
];

const ALL_BOSS_LAYOUTS: readonly BossArenaLayout[] = [
  'classic_triad',
  'tiered_pyramid',
  'twin_towers',
  'asymmetric_ruins',
];

function parseRecentSignatures(recentSignatures: readonly string[]) {
  const prevSpawnStyles = new Set<string>();
  const prevEndStyles = new Set<string>();
  const prevOpenings = new Set<string>();
  const prevBossLayouts = new Set<string>();
  const prevSequences = new Set<string>();

  for (const sig of recentSignatures.slice(-4)) {
    const parts = sig.split('|');
    if (parts[0] === 'B') {
      if (parts[2]) prevBossLayouts.add(parts[2]);
      else if (parts[1]) prevBossLayouts.add(parts[1]);
      continue;
    }
    if (parts[0]) prevSpawnStyles.add(parts[0]);
    if (parts[1]) prevOpenings.add(parts[1]);
    if (parts[2]) prevEndStyles.add(parts[2]);
    if (parts[3]) prevSequences.add(parts[3]);
  }

  return {
    lastSig: recentSignatures[recentSignatures.length - 1] ?? '',
    prevSpawnStyles,
    prevEndStyles,
    prevOpenings,
    prevBossLayouts,
    prevSequences,
  };
}

/**
 * Generates a dedicated Stone Golem boss arena every 5th level (5, 10, 15, ...)
 * with varied arena geometry/objects, and a fully non-repeating randomized level
 * layout, object placement, and enemy layout on all other levels.
 */
export function generateLevel(
  loopNumber = 1,
  variationSeed?: number,
  recentSignatures: readonly string[] = [],
): LevelBlueprint {
  const baseSeed =
    variationSeed !== undefined
      ? variationSeed >>> 0
      : (Date.now() ^ (loopNumber * 2654435761) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;

  const history = parseRecentSignatures(recentSignatures);

  // Retry seed salt up to 5 times if generated signature accidentally matches recent history
  let chosenSeed = baseSeed;
  for (let attempt = 0; attempt < 5; attempt++) {
    const attemptSeed = (baseSeed + attempt * 0x9e3779b9) >>> 0;
    const blueprint = buildLevelWithSeed(loopNumber, attemptSeed, history);
    if (!blueprint.signature || blueprint.signature !== history.lastSig) {
      return blueprint;
    }
    chosenSeed = attemptSeed;
  }

  return buildLevelWithSeed(loopNumber, (chosenSeed ^ 0x85ebca6b) >>> 0, history);
}

function buildLevelWithSeed(
  loopNumber: number,
  seed: number,
  history: ReturnType<typeof parseRecentSignatures>,
): LevelBlueprint {
  const rng = createPrng((seed ^ Math.imul(loopNumber, 7919)) >>> 0);
  const propPool: WorldProp['kind'][] = [
    'ring_monolith',
    'stone_statue',
    'tilted_tablet',
    'rune_pillar',
    'willow_tree',
  ];
  const ruinProps: WorldProp['kind'][] = [
    'ring_monolith',
    'stone_statue',
    'tilted_tablet',
    'rune_pillar',
  ];

  // =========================================================================
  // BONUS LEVEL: KUIL MANA (Levels 3, 6, 9, 12, 18, ...) — Zero enemies!
  // =========================================================================
  if (isBonusLevelNumber(loopNumber)) {
    const platforms: Platform[] = [];
    const mainPath: Platform[] = [];
    const collectibles: Collectible[] = [];
    const props: WorldProp[] = [];
    const flowers: FlowerPatch[] = [];
    let colIdx = 1;
    let platIdx = 1;

    const addCrystal = (x: number, y: number, kind: 'crystal' | 'rune' = 'crystal') => {
      collectibles.push({
        id: `bc_${colIdx++}`,
        x: Math.round(x),
        y: Math.round(y),
        kind,
        collected: false,
        bobOffset: Number((rng() * 3.14).toFixed(2)),
      });
    };

    const spawnY = clampSurfaceY(GROUND_Y - randInt(rng, 0, 18));
    const spawnW = randInt(rng, 440, 520);
    const spawnGround: Platform = {
      id: 'bonus_spawn',
      x: 0,
      y: spawnY,
      w: spawnW,
      h: 210,
      kind: 'ground',
    };
    platforms.push(spawnGround);
    mainPath.push(spawnGround);

    props.push(
      { x: 96, y: spawnY, kind: 'willow_tree', scale: 0.96 },
      { x: spawnW - 110, y: spawnY, kind: 'ring_monolith', scale: 0.94 },
    );
    for (let x = 250; x <= spawnW - 60; x += 58) {
      addCrystal(x, spawnY - 40, x > spawnW - 120 ? 'rune' : 'crystal');
    }
    const flowerColors: Array<'white' | 'blue' | 'gold'> = ['blue', 'gold', 'white'];
    for (let fx = 60; fx < spawnW - 30; fx += randInt(rng, 68, 105)) {
      flowers.push({ x: fx, y: spawnY, color: pick(rng, flowerColors) });
    }

    let cursorX = spawnW;
    let lastY = spawnY;
    const bonusSegments = randInt(rng, 5, 6);

    for (let s = 0; s < bonusSegments; s++) {
      const style = s % 3;
      if (style === 0) {
        // Ascending crystal sky bridge (3 floating islands with rich arcs)
        const steps = 3;
        for (let k = 0; k < steps; k++) {
          const gap = randInt(rng, 56, 84);
          const lift = k === 0 ? randInt(rng, 38, 62) : randInt(rng, 34, 54);
          lastY = clampSurfaceY(Math.max(250, lastY - lift));
          const pw = randInt(rng, 145, 195);
          const px = cursorX + gap;
          const plat: Platform = {
            id: `bfl_${platIdx++}`,
            x: px,
            y: lastY,
            w: pw,
            h: 32,
            kind: 'floating',
            oneWay: true,
          };
          platforms.push(plat);
          mainPath.push(plat);
          addCrystal(px + pw * 0.28, lastY - 38, 'crystal');
          addCrystal(px + pw * 0.5, lastY - 52, k === steps - 1 ? 'rune' : 'crystal');
          addCrystal(px + pw * 0.72, lastY - 38, 'crystal');
          if (k === 1) {
            props.push({ x: px + Math.round(pw * 0.5), y: lastY, kind: 'rune_pillar', scale: 0.85 });
          }
          cursorX = px + pw;
        }
      } else if (style === 1) {
        // Temple garden terrace with stair climb & dual crystal tiers
        const gap = randInt(rng, 54, 86);
        const surfY = clampSurfaceY(Math.min(448, Math.max(365, lastY + randInt(rng, 45, 95))));
        const gw = randInt(rng, 440, 540);
        const gx = cursorX + gap;
        const groundPlat: Platform = {
          id: `bg_${platIdx++}`,
          x: gx,
          y: surfY,
          w: gw,
          h: 210,
          kind: 'ground',
        };
        platforms.push(groundPlat);
        mainPath.push(groundPlat);

        const stW = 128;
        const stH = 74;
        const stX = gx + randInt(rng, 85, 135);
        const stPlat: Platform = {
          id: `bst_${platIdx++}`,
          x: stX,
          y: surfY - stH,
          w: stW,
          h: stH,
          kind: 'stairs',
          oneWay: true,
          stairDir: 'up',
        };
        platforms.push(stPlat);

        const upW = 190;
        const upX = stX + stW + 18;
        const upY = clampSurfaceY(surfY - 148);
        platforms.push({
          id: `bfl_${platIdx++}`,
          x: upX,
          y: upY,
          w: upW,
          h: 32,
          kind: 'floating',
          oneWay: true,
        });
        addCrystal(stX + stW * 0.5, stPlat.y - 26, 'crystal');
        addCrystal(upX + upW * 0.3, upY - 40, 'crystal');
        addCrystal(upX + upW * 0.5, upY - 44, 'rune');
        addCrystal(upX + upW * 0.7, upY - 40, 'crystal');
        for (let cx = gx + 60; cx <= gx + gw - 50; cx += 72) {
          addCrystal(cx, surfY - 36, 'crystal');
        }
        props.push({ x: gx + gw - 85, y: surfY, kind: pick(rng, ['stone_statue', 'willow_tree']), scale: 0.9 });
        for (let fx = gx + 28; fx < gx + gw - 28; fx += 76) {
          flowers.push({ x: fx, y: surfY, color: pick(rng, flowerColors) });
        }
        cursorX = gx + gw;
        lastY = surfY;
      } else {
        // Cascading floating shrine platforms
        for (let k = 0; k < 2; k++) {
          const gap = randInt(rng, 58, 86);
          lastY = clampSurfaceY(Math.max(295, Math.min(430, lastY + (k === 0 ? -42 : 28))));
          const pw = randInt(rng, 175, 225);
          const px = cursorX + gap;
          const plat: Platform = {
            id: `bfl_${platIdx++}`,
            x: px,
            y: lastY,
            w: pw,
            h: 32,
            kind: 'floating',
            oneWay: true,
          };
          platforms.push(plat);
          mainPath.push(plat);
          addCrystal(px + pw * 0.3, lastY - 38, 'crystal');
          addCrystal(px + pw * 0.7, lastY - 38, k === 1 ? 'rune' : 'crystal');
          props.push({ x: px + Math.round(pw * 0.5), y: lastY, kind: 'ring_monolith', scale: 0.8 });
          cursorX = px + pw;
        }
      }
    }

    const sanctuaryX = cursorX + 74;
    const sanctuaryY = clampSurfaceY(Math.max(300, Math.min(420, lastY - 12)));
    const sanctuaryW = 460;
    const sanctuaryPlat: Platform = {
      id: 'bonus_sanctuary',
      x: sanctuaryX,
      y: sanctuaryY,
      w: sanctuaryW,
      h: 240,
      kind: 'sanctuary',
      oneWay: false,
    };
    platforms.push(sanctuaryPlat);
    mainPath.push(sanctuaryPlat);

    // Reachability safety pass for Bonus Sanctuary
    for (let i = 0; i < mainPath.length - 1; i++) {
      const prev = mainPath[i];
      const curr = mainPath[i + 1];
      const prevExitY = getPlatformExitY(prev);
      const currEntryY = getPlatformEntryY(curr);
      const gapX = curr.x - (prev.x + prev.w);
      const climb = prevExitY - currEntryY;
      if (gapX > MAX_GAP_CLIMB || climb > MAX_JUMP_CLIMB) {
        const bridgeX = prev.x + prev.w + Math.max(12, Math.round((gapX - 96) * 0.5));
        const bridgeY = clampSurfaceY((prevExitY + currEntryY) * 0.5);
        platforms.push({
          id: `bbridge_${platIdx++}`,
          x: bridgeX,
          y: bridgeY,
          w: 96,
          h: 30,
          kind: 'floating',
          oneWay: true,
        });
      }
    }

    const goalX = sanctuaryX + Math.round(sanctuaryW * 0.56);
    const goalY = sanctuaryY;
    addCrystal(sanctuaryX + 86, sanctuaryY - 40, 'rune');
    addCrystal(sanctuaryX + 148, sanctuaryY - 48, 'rune');
    props.push(
      { x: sanctuaryX + 96, y: sanctuaryY, kind: 'rune_pillar', scale: 0.92 },
      { x: goalX, y: goalY, kind: 'sanctuary_altar', scale: 1.12 },
    );
    for (let fx = sanctuaryX + 26; fx < sanctuaryX + sanctuaryW - 26; fx += 64) {
      flowers.push({ x: fx, y: goalY, color: fx % 128 === 0 ? 'gold' : 'blue' });
    }

    return {
      biome: 'twilight_mist',
      platforms,
      collectibles,
      hazards: [],
      checkpoints: [
        {
          id: 'b_cp1',
          x: Math.round(sanctuaryX * 0.48),
          y: platforms.find((p) => p.kind === 'ground' && p.x > sanctuaryX * 0.3)?.y ?? spawnY,
          activated: false,
        },
      ].filter((cp) => platforms.some((p) => cp.x >= p.x && cp.x <= p.x + p.w && Math.abs(p.y - cp.y) < 4)),
      props,
      flowers,
      goalX,
      goalY,
      spawnX: SAFE_SPAWN_X,
      spawnY,
      worldWidth: sanctuaryX + sanctuaryW + 140,
      layoutSeed: seed,
      signature: `BONUS|${loopNumber}`,
      isBonusLevel: true,
    };
  }

  // =========================================================================
  // LEVEL 4 SPECIAL RIVAL DUEL: BOLT (Human Lightning Rival -> Future Ally!)
  // =========================================================================
  if (isBoltRivalLevel(loopNumber)) {
    const arenaW = 1320;
    const groundY = GROUND_Y;
    const bossPlatforms: Platform[] = [
      { id: 'bolt_ground', x: 0, y: groundY, w: arenaW, h: 190, kind: 'ground' },
      { id: 'bolt_plat_l', x: 210, y: groundY - 148, w: 185, h: 32, kind: 'floating', oneWay: true },
      { id: 'bolt_plat_m', x: 560, y: groundY - 190, w: 200, h: 32, kind: 'floating', oneWay: true },
      { id: 'bolt_plat_r', x: 925, y: groundY - 148, w: 185, h: 32, kind: 'floating', oneWay: true },
    ];
    const bossCollectibles: Collectible[] = [
      { id: 'bolt_c1', x: 302, y: groundY - 188, kind: 'crystal', collected: false, bobOffset: 0.4 },
      { id: 'bolt_c2', x: 660, y: groundY - 230, kind: 'rune', collected: false, bobOffset: 1.2 },
      { id: 'bolt_c3', x: 1017, y: groundY - 188, kind: 'crystal', collected: false, bobOffset: 2.0 },
    ];
    const bossProps: WorldProp[] = [
      { x: 110, y: groundY, kind: 'willow_tree', scale: 0.96 },
      { x: 430, y: groundY, kind: 'rune_pillar', scale: 0.9 },
      { x: 660, y: groundY, kind: 'ring_monolith', scale: 0.95 },
      { x: 890, y: groundY, kind: 'rune_pillar', scale: 0.9 },
      { x: 1210, y: groundY, kind: 'willow_tree', scale: 0.96 },
    ];
    const bossFlowers: FlowerPatch[] = [
      { x: 160, y: groundY, color: 'gold' },
      { x: 340, y: groundY, color: 'white' },
      { x: 520, y: groundY, color: 'gold' },
      { x: 760, y: groundY, color: 'blue' },
      { x: 960, y: groundY, color: 'gold' },
      { x: 1140, y: groundY, color: 'white' },
    ];

    return {
      biome: 'golden_sunset',
      platforms: bossPlatforms,
      collectibles: bossCollectibles,
      hazards: [],
      checkpoints: [],
      props: bossProps,
      flowers: bossFlowers,
      goalX: -9999,
      goalY: groundY,
      spawnX: 220,
      spawnY: groundY,
      worldWidth: arenaW,
      layoutSeed: seed,
      signature: 'BOLT_DUEL',
      isBossLevel: true,
      bossKind: 'bolt',
      arenaMinX: 130,
      arenaMaxX: arenaW - 130,
      bossSpawnX: arenaW - 330,
      bossSpawnY: groundY,
    };
  }

  // =========================================================================
  // LEVEL 26 FINAL BOSS ARENA: PENYIHIR HITAM RAKSASA (3 One-Way Platforms)
  // =========================================================================
  if (isFinalBossLevel(loopNumber)) {
    const arenaW = 1440;
    const groundY = GROUND_Y;
    const finalPlatforms: Platform[] = [
      { id: 'final_ground', x: 0, y: groundY, w: arenaW, h: 190, kind: 'ground' },
      // Left mid-height one-way platform (easy 1 jump apex ~138px, above low sweep)
      { id: 'final_plat_left', x: 150, y: groundY - 114, w: 210, h: 28, kind: 'floating', oneWay: true },
      // Right mid-height one-way platform
      { id: 'final_plat_right', x: arenaW - 360, y: groundY - 114, w: 210, h: 28, kind: 'floating', oneWay: true },
      // Center-top one-way platform (reachable from left/right platforms, clear of top HUD/boss bar)
      { id: 'final_plat_top', x: 605, y: groundY - 216, w: 230, h: 28, kind: 'floating', oneWay: true },
    ];
    const finalCollectibles: Collectible[] = [
      { id: 'fc1', x: 255, y: groundY - 154, kind: 'crystal', collected: false, bobOffset: 0.3 },
      { id: 'fc2', x: 720, y: groundY - 256, kind: 'rune', collected: false, bobOffset: 1.1 },
      { id: 'fc3', x: arenaW - 255, y: groundY - 154, kind: 'crystal', collected: false, bobOffset: 2.0 },
    ];
    const finalProps: WorldProp[] = [
      { x: 96, y: groundY, kind: 'stone_statue', scale: 1.05 },
      { x: 390, y: groundY, kind: 'rune_pillar', scale: 1.0 },
      { x: 720, y: groundY, kind: 'ring_monolith', scale: 1.18 },
      { x: arenaW - 390, y: groundY, kind: 'rune_pillar', scale: 1.0 },
      { x: arenaW - 96, y: groundY, kind: 'stone_statue', scale: 1.05 },
    ];
    const finalFlowers: FlowerPatch[] = [
      { x: 205, y: groundY, color: 'blue' },
      { x: 520, y: groundY, color: 'white' },
      { x: 920, y: groundY, color: 'blue' },
      { x: arenaW - 205, y: groundY, color: 'gold' },
    ];

    return {
      biome: 'obsidian_storm',
      platforms: finalPlatforms,
      collectibles: finalCollectibles,
      hazards: [],
      checkpoints: [],
      props: finalProps,
      flowers: finalFlowers,
      goalX: -9999,
      goalY: groundY,
      spawnX: 220,
      spawnY: groundY,
      worldWidth: arenaW,
      layoutSeed: seed,
      signature: 'FINAL_BOSS_LV26',
      isBossLevel: true,
      bossKind: 'final_boss',
      arenaMinX: 110,
      arenaMaxX: arenaW - 110,
      bossSpawnX: arenaW - 390,
      bossSpawnY: groundY,
    };
  }

  // =========================================================================
  // BOSS ARENA (every 5th level: 5, 10, 15, ...) — Rotating Ruin Bosses!
  // =========================================================================
  if (loopNumber % 5 === 0) {
    const bossKind = pickBossKindForLevel(loopNumber);
    const bossLayoutCandidates = ALL_BOSS_LAYOUTS.filter((l) => !history.prevBossLayouts.has(l));
    const bossLayout = pick(
      rng,
      bossLayoutCandidates.length > 0 ? bossLayoutCandidates : ALL_BOSS_LAYOUTS,
    );

    const arenaW = randInt(rng, 1480, 1740);
    const groundY = clampSurfaceY(GROUND_Y + randInt(rng, -10, 10));
    const spawnX = randInt(rng, 150, 210);
    const bossSpawnX = arenaW - randInt(rng, 420, 560);

    const bossPlatforms: Platform[] = [
      {
        id: 'boss_arena_ground',
        x: 0,
        y: groundY,
        w: arenaW,
        h: 190,
        kind: 'ground',
      },
    ];
    const bossCollectibles: Collectible[] = [];

    if (bossLayout === 'classic_triad') {
      const leftY = groundY - randInt(rng, 148, 170);
      const midY = groundY - randInt(rng, 184, 212);
      const rightY = groundY - randInt(rng, 148, 170);
      const leftX = randInt(rng, 210, 280);
      const midX = Math.round(arenaW * 0.5) - randInt(rng, 70, 105);
      const rightX = arenaW - randInt(rng, 370, 440);
      const wL = randInt(rng, 155, 195);
      const wM = randInt(rng, 160, 210);
      const wR = randInt(rng, 155, 195);
      bossPlatforms.push(
        { id: 'boss_plat_l', x: leftX, y: leftY, w: wL, h: 32, kind: 'floating', oneWay: true },
        { id: 'boss_plat_m', x: midX, y: midY, w: wM, h: 32, kind: 'floating', oneWay: true },
        { id: 'boss_plat_r', x: rightX, y: rightY, w: wR, h: 32, kind: 'floating', oneWay: true },
      );
      bossCollectibles.push(
        { id: 'bc1', x: leftX + Math.round(wL * 0.5), y: leftY - 40, kind: 'crystal', collected: false, bobOffset: 0.4 },
        { id: 'bc2', x: midX + Math.round(wM * 0.5), y: midY - 40, kind: 'rune', collected: false, bobOffset: 1.2 },
        { id: 'bc3', x: rightX + Math.round(wR * 0.5), y: rightY - 40, kind: 'crystal', collected: false, bobOffset: 2.1 },
      );
    } else if (bossLayout === 'tiered_pyramid') {
      const y1 = groundY - randInt(rng, 140, 158);
      const y2 = y1 - randInt(rng, 66, 78);
      const cX = Math.round(arenaW * 0.5);
      const wSide = randInt(rng, 165, 205);
      const wTop = randInt(rng, 185, 235);
      const lX = cX - randInt(rng, 350, 430);
      const rX = cX + randInt(rng, 160, 240);
      const tX = cX - Math.round(wTop * 0.5) + randInt(rng, -40, 40);
      bossPlatforms.push(
        { id: 'boss_pyr_l', x: lX, y: y1, w: wSide, h: 32, kind: 'floating', oneWay: true },
        { id: 'boss_pyr_r', x: rX, y: y1 + randInt(rng, -10, 10), w: wSide, h: 32, kind: 'floating', oneWay: true },
        { id: 'boss_pyr_top', x: tX, y: y2, w: wTop, h: 34, kind: 'floating', oneWay: true },
      );
      bossCollectibles.push(
        { id: 'bc1', x: lX + Math.round(wSide * 0.5), y: y1 - 38, kind: 'crystal', collected: false, bobOffset: 0.3 },
        { id: 'bc2', x: tX + Math.round(wTop * 0.35), y: y2 - 40, kind: 'rune', collected: false, bobOffset: 1.4 },
        { id: 'bc3', x: tX + Math.round(wTop * 0.65), y: y2 - 40, kind: 'rune', collected: false, bobOffset: 2.3 },
        { id: 'bc4', x: rX + Math.round(wSide * 0.5), y: y1 - 38, kind: 'crystal', collected: false, bobOffset: 0.9 },
      );
    } else if (bossLayout === 'twin_towers') {
      const lX = randInt(rng, 280, 360);
      const rX = arenaW - randInt(rng, 520, 620);
      const lowY = groundY - randInt(rng, 144, 162);
      const highY = lowY - randInt(rng, 68, 82);
      const wA = randInt(rng, 175, 220);
      const wB = randInt(rng, 155, 195);
      bossPlatforms.push(
        { id: 'boss_tw_l1', x: lX, y: lowY, w: wA, h: 32, kind: 'floating', oneWay: true },
        { id: 'boss_tw_l2', x: lX + randInt(rng, 90, 150), y: highY, w: wB, h: 30, kind: 'floating', oneWay: true },
        { id: 'boss_tw_r1', x: rX, y: lowY + randInt(rng, -8, 8), w: wA, h: 32, kind: 'floating', oneWay: true },
        { id: 'boss_tw_r2', x: rX - randInt(rng, 60, 120), y: highY, w: wB, h: 30, kind: 'floating', oneWay: true },
      );
      bossCollectibles.push(
        { id: 'bc1', x: lX + Math.round(wA * 0.5), y: lowY - 38, kind: 'crystal', collected: false, bobOffset: 0.6 },
        { id: 'bc2', x: lX + 120 + Math.round(wB * 0.5), y: highY - 40, kind: 'rune', collected: false, bobOffset: 1.7 },
        { id: 'bc3', x: rX - 70 + Math.round(wB * 0.5), y: highY - 40, kind: 'rune', collected: false, bobOffset: 2.5 },
      );
    } else {
      // 'asymmetric_ruins'
      const p1X = randInt(rng, 220, 300);
      const p1Y = groundY - randInt(rng, 142, 162);
      const p2X = p1X + randInt(rng, 240, 320);
      const p2Y = p1Y - randInt(rng, 52, 72);
      const p3X = arenaW - randInt(rng, 520, 600);
      const p3Y = groundY - randInt(rng, 152, 180);
      bossPlatforms.push(
        { id: 'boss_as_1', x: p1X, y: p1Y, w: randInt(rng, 160, 200), h: 32, kind: 'floating', oneWay: true },
        { id: 'boss_as_2', x: p2X, y: p2Y, w: randInt(rng, 180, 230), h: 32, kind: 'floating', oneWay: true },
        { id: 'boss_as_3', x: p3X, y: p3Y, w: randInt(rng, 175, 225), h: 32, kind: 'floating', oneWay: true },
      );
      bossCollectibles.push(
        { id: 'bc1', x: p1X + 85, y: p1Y - 40, kind: 'crystal', collected: false, bobOffset: 0.5 },
        { id: 'bc2', x: p2X + 100, y: p2Y - 40, kind: 'rune', collected: false, bobOffset: 1.6 },
        { id: 'bc3', x: p3X + 95, y: p3Y - 40, kind: 'crystal', collected: false, bobOffset: 2.4 },
      );
    }

    const bossProps: WorldProp[] = [];
    const propCount = randInt(rng, 4, 7);
    let px = randInt(rng, 70, 130);
    for (let i = 0; i < propCount && px < arenaW - 90; i++) {
      bossProps.push({
        x: px,
        y: groundY,
        kind: pick(rng, propPool),
        scale: Number(randRange(rng, 0.82, 1.12).toFixed(2)),
      });
      px += randInt(rng, 210, 340);
    }

    const bossFlowers: FlowerPatch[] = [];
    const colors: Array<'white' | 'blue' | 'gold'> = ['white', 'blue', 'gold'];
    for (let fx = randInt(rng, 55, 95); fx < arenaW - 60; fx += randInt(rng, 85, 145)) {
      bossFlowers.push({
        x: fx,
        y: groundY,
        color: pick(rng, colors),
      });
    }

    return {
      biome: pickBiomeForLevel(loopNumber),
      platforms: bossPlatforms,
      collectibles: bossCollectibles,
      hazards: [],
      checkpoints: [],
      props: bossProps,
      flowers: bossFlowers,
      goalX: -9999,
      goalY: groundY,
      spawnX,
      spawnY: groundY,
      worldWidth: arenaW,
      layoutSeed: seed,
      signature: `B|${bossKind}|${bossLayout}`,
      isBossLevel: true,
      bossKind,
      arenaMinX: 180,
      arenaMaxX: arenaW - 140,
      bossSpawnX,
      bossSpawnY: groundY,
    };
  }

  // =========================================================================
  // NORMAL LEVELS — RICH 12-ARCHETYPE ANTI-REPETITION PROCEDURAL WORLD
  // =========================================================================
  const platforms: Platform[] = [];
  const mainPath: Platform[] = [];
  const archZones: Array<{ x1: number; x2: number }> = [];
  const collectibles: Collectible[] = [];
  const hazards: Hazard[] = [];
  const checkpoints: Checkpoint[] = [];
  const props: WorldProp[] = [];
  const flowers: FlowerPatch[] = [];

  const speedScale = 1 + Math.min(0.85, (loopNumber - 1) * 0.11);
  const targetEnemyBoost = Math.min(6, Math.max(0, loopNumber - 1));
  let colIdx = 1;
  let hazIdx = 1;
  let platIdx = 1;

  const addCollectible = (x: number, y: number, kind: 'crystal' | 'rune' = 'crystal') => {
    collectibles.push({
      id: `c${colIdx++}`,
      x: Math.round(x),
      y: Math.round(y),
      kind,
      collected: false,
      bobOffset: Number((rng() * 3.14).toFixed(2)),
    });
  };

  const addCollectibleArc = (startX: number, endX: number, baseY: number, count: number, lift = 28) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = startX + (endX - startX) * t;
      const arc = Math.sin(t * Math.PI) * lift;
      addCollectible(x, baseY - arc, i === Math.floor(count / 2) && rng() > 0.6 ? 'rune' : 'crystal');
    }
  };

  const overlapsArch = (minX: number, maxX: number): boolean => {
    return archZones.some((az) => maxX > az.x1 - 24 && minX < az.x2 + 24);
  };

  let platformEnemyCount = 0;

  const getEnemyProfile = (kind: HazardKind) => {
    switch (kind) {
      case 'iron_guardian':
        return { hp: 30, radius: 23, speedMult: 0.82, hoverMin: 44, hoverMax: 52 };
      case 'frost_knight':
        return { hp: 45, radius: 23, speedMult: 0.88, hoverMin: 48, hoverMax: 58 };
      case 'ember_imp':
        return { hp: 15, radius: 19, speedMult: 1.18, hoverMin: 54, hoverMax: 76 };
      case 'sentinel':
        return { hp: 15, radius: 20, speedMult: 1.0, hoverMin: 45, hoverMax: 58 };
      default:
        return { hp: 15, radius: 20, speedMult: 1.02, hoverMin: 52, hoverMax: 74 };
    }
  };

  const addHazard = (
    x: number,
    minX: number,
    maxX: number,
    surfaceY: number,
    baseSpeed: number,
    kind?: HazardKind,
    ignoreArchCheck = false,
  ): boolean => {
    const safeMin = Math.max(SAFE_HAZARD_MIN_X, Math.round(minX));
    const safeMax = Math.round(maxX);
    const span = safeMax - safeMin;
    if (span < 78) return false;
    if (!ignoreArchCheck && overlapsArch(safeMin, safeMax)) return false;

    let chosenKind: HazardKind;
    if (kind) {
      if ((kind === 'wisp' || kind === 'sentinel') && rng() < 0.3) {
        chosenKind = 'ember_imp';
      } else {
        chosenKind = kind;
      }
    } else if (span >= 145 && rng() < 0.42) {
      chosenKind = rng() > 0.5 ? 'iron_guardian' : 'frost_knight';
    } else {
      chosenKind = pick(rng, ['sentinel', 'wisp', 'ember_imp'] as const);
    }

    const profile = getEnemyProfile(chosenKind);
    const hoverOffset = randInt(rng, profile.hoverMin, profile.hoverMax);
    const jitteredX = Math.max(
      safeMin + 14,
      Math.min(safeMax - 14, Math.round(x + randInt(rng, -26, 26))),
    );
    const dir = rng() > 0.5 ? 1 : -1;
    const variedSpeed = Math.round(baseSpeed * profile.speedMult * randRange(rng, 0.86, 1.2) * speedScale);

    hazards.push({
      id: `h${hazIdx++}`,
      x: jitteredX,
      y: Math.round(surfaceY - hoverOffset),
      minX: safeMin,
      maxX: safeMax,
      vx: Math.max(40, variedSpeed) * dir,
      radius: profile.radius,
      kind: chosenKind,
      phase: Number((rng() * 3.14).toFixed(2)),
      hp: profile.hp,
      maxHp: profile.hp,
    });
    return true;
  };

  const addPlatformHazard = (
    plat: Platform,
    baseSpeed: number,
    kind?: HazardKind,
  ): boolean => {
    if (plat.kind !== 'floating') return false;
    if (plat.x < SAFE_HAZARD_MIN_X) return false;
    const minX = Math.round(plat.x + 28);
    const maxX = Math.round(plat.x + plat.w - 26);
    if (maxX - minX < 76) return false;

    const centerFrac = randRange(rng, 0.35, 0.65);
    if (addHazard(minX + (maxX - minX) * centerFrac, minX, maxX, plat.y, baseSpeed, kind, true)) {
      platformEnemyCount++;
      return true;
    }
    return false;
  };

  const addFlowersAlong = (startX: number, endX: number, surfaceY: number, count: number) => {
    if (endX - startX < 64 || count <= 0) return;
    const colors: Array<'white' | 'blue' | 'gold'> = ['white', 'blue', 'gold'];
    for (let i = 0; i < count; i++) {
      flowers.push({
        x: Math.round(randRange(rng, startX + 20, endX - 20)),
        y: surfaceY,
        color: pick(rng, colors),
      });
    }
  };

  const maybeAddCheckpoint = (x: number, y: number, minXAllowed: number) => {
    if (x >= nextCheckpointTarget && cpIdx <= 3 && x >= minXAllowed) {
      checkpoints.push({ id: `cp${cpIdx++}`, x: Math.round(x), y: Math.round(y), activated: false });
      props.push({ x: Math.round(x), y: Math.round(y), kind: 'rune_pillar', scale: 1 });
      nextCheckpointTarget = x + randInt(rng, 1150, 1520);
      return true;
    }
    return false;
  };

  // =========================================================================
  // 1. VARIED SPAWN ZONE (4 distinct opening silhouettes, always safe)
  // =========================================================================
  const spawnCandidates = ALL_SPAWN_STYLES.filter((s) => !history.prevSpawnStyles.has(s));
  const spawnStyle = pick(rng, spawnCandidates.length > 0 ? spawnCandidates : ALL_SPAWN_STYLES);

  const spawnY = clampSurfaceY(GROUND_Y + randInt(rng, -32, 12));
  const spawnW =
    spawnStyle === 'cliff_leap'
      ? randInt(rng, 340, 420)
      : spawnStyle === 'stair_balcony'
        ? randInt(rng, 520, 640)
        : randInt(rng, 420, 560);

  const spawnGround: Platform = {
    id: 'g_spawn',
    x: 0,
    y: spawnY,
    w: spawnW,
    h: 190,
    kind: 'ground',
  };
  platforms.push(spawnGround);
  mainPath.push(spawnGround);

  if (spawnStyle === 'meadow_grove') {
    props.push({
      x: randInt(rng, 68, 130),
      y: spawnY,
      kind: pick(rng, ['willow_tree', 'ring_monolith']),
      scale: Number(randRange(rng, 0.86, 1.06).toFixed(2)),
    });
    if (rng() > 0.25) {
      props.push({
        x: randInt(rng, 290, spawnW - 70),
        y: spawnY,
        kind: pick(rng, propPool),
        scale: Number(randRange(rng, 0.8, 0.98).toFixed(2)),
      });
    }
    addCollectibleArc(295, spawnW - 45, spawnY - 36, randInt(rng, 1, 2), 20);
  } else if (spawnStyle === 'stair_balcony') {
    const sW = randInt(rng, 108, 142);
    const sH = randInt(rng, 64, 78);
    const sX = randInt(rng, 270, 320);
    platforms.push({
      id: `st_${platIdx++}`,
      x: sX,
      y: spawnY - sH,
      w: sW,
      h: sH,
      kind: 'stairs',
      oneWay: true,
      stairDir: 'up',
    });
    const balW = randInt(rng, 145, 195);
    const balX = Math.min(spawnW - 20, sX + sW + randInt(rng, 8, 28));
    const balY = clampSurfaceY(spawnY - randInt(rng, 146, 158));
    platforms.push({
      id: `fl_${platIdx++}`,
      x: balX,
      y: balY,
      w: balW,
      h: 30,
      kind: 'floating',
      oneWay: true,
    });
    addCollectible(balX + balW * 0.5, balY - 38, 'rune');
    props.push({
      x: randInt(rng, 75, 130),
      y: spawnY,
      kind: pick(rng, ruinProps),
      scale: 0.92,
    });
  } else if (spawnStyle === 'stone_gate') {
    props.push({
      x: randInt(rng, 95, 140),
      y: spawnY,
      kind: 'stone_statue',
      scale: Number(randRange(rng, 0.92, 1.08).toFixed(2)),
    });
    props.push({
      x: randInt(rng, 285, Math.min(350, spawnW - 120)),
      y: spawnY,
      kind: 'ring_monolith',
      scale: 0.94,
    });
    if (spawnW >= 480) {
      const gateW = randInt(rng, 115, 150);
      const gateX = spawnW - gateW - randInt(rng, 35, 65);
      platforms.push({
        id: `arch_${platIdx++}`,
        x: gateX,
        y: spawnY - 158,
        w: gateW,
        h: 54,
        kind: 'arch_ceiling',
        oneWay: false,
      });
      archZones.push({ x1: gateX, x2: gateX + gateW });
      addCollectible(gateX + gateW * 0.5, spawnY - 34, 'crystal');
    }
  } else {
    // 'cliff_leap'
    props.push({
      x: randInt(rng, 70, 125),
      y: spawnY,
      kind: pick(rng, ['tilted_tablet', 'rune_pillar', 'willow_tree']),
      scale: 0.9,
    });
    addCollectible(spawnW - 48, spawnY - 42, 'crystal');
  }
  addFlowersAlong(40, spawnW - 20, spawnY, randInt(rng, 2, 6));

  // =========================================================================
  // 2. NON-REPEATING PROCEDURAL ARCHETYPE DECK (12 DISTINCT STRUCTURAL TYPES)
  // =========================================================================
  const targetEndX = randInt(rng, 3350, 4680);
  let cursorX = spawnW;
  let lastGroundY = spawnY;
  let lastArchetype: SegmentArchetype | null = null;
  let segCount = 0;
  let cpIdx = 1;
  let nextCheckpointTarget = randInt(rng, 1180, 1580);

  // Build a shuffled deck so every level draws a fresh, non-repeating combination
  const deck = shuffle(rng, ALL_ARCHETYPES);
  // Ensure the very first segment after spawn never repeats recent openings
  const firstPool = ALL_ARCHETYPES.filter(
    (a) =>
      !history.prevOpenings.has(a) &&
      (spawnStyle !== 'cliff_leap' || a !== 'crouch_arch'),
  );
  const firstArchetype =
    spawnStyle === 'cliff_leap'
      ? pick(
          rng,
          firstPool.filter((a) =>
            ['floating_chain', 'sky_bridge', 'ruin_colonnade', 'zigzag_ascent'].includes(a),
          ).length > 0
            ? firstPool.filter((a) =>
                ['floating_chain', 'sky_bridge', 'ruin_colonnade', 'zigzag_ascent'].includes(a),
              )
            : ['floating_chain', 'sky_bridge', 'ruin_colonnade'] as const,
        )
      : pick(rng, firstPool.length > 0 ? firstPool : ALL_ARCHETYPES);

  const orderedDeck: SegmentArchetype[] = [
    firstArchetype,
    ...deck.filter((a) => a !== firstArchetype),
  ];
  let deckIndex = 0;
  const usedArchetypes: SegmentArchetype[] = [];

  while (cursorX < targetEndX) {
    let chosen: SegmentArchetype;
    if (deckIndex < orderedDeck.length) {
      chosen = orderedDeck[deckIndex++];
      if (chosen === lastArchetype && deckIndex < orderedDeck.length) {
        const swap = orderedDeck[deckIndex];
        orderedDeck[deckIndex] = chosen;
        chosen = swap;
      }
    } else {
      const candidates = ALL_ARCHETYPES.filter((t) => t !== lastArchetype);
      chosen = pick(rng, candidates);
    }

    lastArchetype = chosen;
    usedArchetypes.push(chosen);
    segCount++;

    if (chosen === 'stair_terrace') {
      const gap = randInt(rng, 52, 112);
      const surfY = clampSurfaceY(Math.max(366, lastGroundY + randInt(rng, -56, 40)));
      const segW = randInt(rng, 430, 650);
      const segX = cursorX + gap;

      const groundSeg: Platform = {
        id: `g_${platIdx++}`,
        x: segX,
        y: surfY,
        w: segW,
        h: 190,
        kind: 'ground',
      };
      platforms.push(groundSeg);
      mainPath.push(groundSeg);
      maybeAddCheckpoint(segX + randInt(rng, 42, 74), surfY, segX + 36);

      const stairW = randInt(rng, 112, 160);
      const stairH = randInt(rng, 68, 82);
      const stairX = segX + randInt(rng, 60, Math.max(85, segW - stairW - 200));
      const stairDir: 'up' | 'down' = rng() > 0.35 ? 'up' : 'down';

      const stairPlat: Platform = {
        id: `st_${platIdx++}`,
        x: stairX,
        y: surfY - stairH,
        w: stairW,
        h: stairH,
        kind: 'stairs',
        oneWay: true,
        stairDir,
      };
      platforms.push(stairPlat);

      const terraceW = randInt(rng, 155, 250);
      const terraceY = clampSurfaceY(Math.min(surfY - 148, stairPlat.y - randInt(rng, 66, 80)));
      const terraceX =
        stairDir === 'up'
          ? stairX + stairW + randInt(rng, -14, 52)
          : Math.max(segX + 20, stairX - terraceW + randInt(rng, -38, 18));

      const terracePlat: Platform = {
        id: `fl_${platIdx++}`,
        x: terraceX,
        y: terraceY,
        w: terraceW,
        h: 32,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(terracePlat);

      if (rng() > 0.25 || platformEnemyCount < 1) {
        addPlatformHazard(terracePlat, randInt(rng, 58, 84), rng() > 0.4 ? 'wisp' : 'sentinel');
      }

      addCollectible(stairX + stairW * 0.5, stairPlat.y - 26, 'crystal');
      addCollectible(terraceX + terraceW * 0.5, terraceY - 38, rng() > 0.45 ? 'rune' : 'crystal');

      if (rng() > 0.3) {
        props.push({
          x: terraceX + randInt(rng, 40, terraceW - 40),
          y: terraceY,
          kind: pick(rng, ruinProps),
          scale: Number(randRange(rng, 0.74, 0.88).toFixed(2)),
        });
      }
      props.push({
        x: segX + segW - randInt(rng, 52, 120),
        y: surfY,
        kind: pick(rng, propPool),
        scale: Number(randRange(rng, 0.84, 1.06).toFixed(2)),
      });
      addFlowersAlong(segX, segX + segW, surfY, randInt(rng, 2, 6));

      const rightOpenSpan = segX + segW - (stairX + stairW + 24);
      const leftOpenSpan = stairX - (segX + 50);
      if (rightOpenSpan >= 115 && (leftOpenSpan < 115 || rng() > 0.4)) {
        addHazard(
          stairX + stairW + rightOpenSpan * 0.5,
          stairX + stairW + 24,
          segX + segW - 34,
          surfY,
          randInt(rng, 68, 96),
        );
      } else if (leftOpenSpan >= 115) {
        addHazard(
          (segX + 50 + stairX) * 0.5,
          segX + 50,
          stairX - 18,
          surfY,
          randInt(rng, 66, 92),
        );
      }

      cursorX = segX + segW;
      lastGroundY = surfY;
    } else if (chosen === 'stepped_plateau') {
      const ascending = rng() > 0.32 || lastGroundY > 420;
      const lowerW = randInt(rng, 240, 380);
      const lowerY = clampSurfaceY(Math.max(350, lastGroundY + randInt(rng, -28, 30)));
      const lowerX = cursorX + randInt(rng, 54, 110);

      const lowerSeg: Platform = {
        id: `g_${platIdx++}`,
        x: lowerX,
        y: lowerY,
        w: lowerW,
        h: 210,
        kind: 'ground',
      };
      platforms.push(lowerSeg);
      mainPath.push(lowerSeg);

      if (ascending) {
        const stairW = randInt(rng, 102, 152);
        const stairH = randInt(rng, 48, 76);
        const stairX = lowerX + lowerW - stairW + randInt(rng, 8, 46);
        const stairPlat: Platform = {
          id: `st_${platIdx++}`,
          x: stairX,
          y: lowerY - stairH,
          w: stairW,
          h: stairH,
          kind: 'stairs',
          oneWay: true,
          stairDir: 'up',
        };
        platforms.push(stairPlat);
        mainPath.push(stairPlat);

        const upperY = clampSurfaceY(Math.max(340, stairPlat.y - randInt(rng, -4, 34)));
        const upperX = stairX + stairW + randInt(rng, 16, 68);
        const upperW = randInt(rng, 300, 490);

        const upperSeg: Platform = {
          id: `g_${platIdx++}`,
          x: upperX,
          y: upperY,
          w: upperW,
          h: 240,
          kind: 'ground',
        };
        platforms.push(upperSeg);
        mainPath.push(upperSeg);
        maybeAddCheckpoint(upperX + 48, upperY, upperX + 36);

        let upperStairEnd = upperX + 48;
        if (rng() > 0.4 && upperW >= 390 && upperY >= 360) {
          const bStairW = randInt(rng, 96, 126);
          const bStairH = randInt(rng, 68, 80);
          const bStairX = upperX + randInt(rng, 45, 95);
          platforms.push({
            id: `st_${platIdx++}`,
            x: bStairX,
            y: upperY - bStairH,
            w: bStairW,
            h: bStairH,
            kind: 'stairs',
            oneWay: true,
            stairDir: 'up',
          });
          upperStairEnd = bStairX + bStairW + 24;

          const bonusW = randInt(rng, 150, 210);
          const bonusX = bStairX + bStairW + randInt(rng, 8, 38);
          const bonusY = clampSurfaceY(upperY - randInt(rng, 148, 160));
          const bonusPlat: Platform = {
            id: `fl_${platIdx++}`,
            x: bonusX,
            y: bonusY,
            w: bonusW,
            h: 30,
            kind: 'floating',
            oneWay: true,
          };
          platforms.push(bonusPlat);
          if (rng() > 0.35) {
            addPlatformHazard(bonusPlat, randInt(rng, 56, 78), 'sentinel');
          }
          addCollectible(bonusX + bonusW * 0.5, bonusY - 38, 'rune');
        }

        addCollectible(stairX + stairW * 0.55, stairPlat.y - 26, 'crystal');
        addCollectible(upperX + upperW * 0.65, upperY - 38, rng() > 0.5 ? 'rune' : 'crystal');
        props.push({
          x: lowerX + randInt(rng, 45, Math.max(60, lowerW - 105)),
          y: lowerY,
          kind: pick(rng, propPool),
          scale: Number(randRange(rng, 0.85, 1.05).toFixed(2)),
        });
        props.push({
          x: upperX + randInt(rng, 95, upperW - 65),
          y: upperY,
          kind: pick(rng, propPool),
          scale: Number(randRange(rng, 0.85, 1.05).toFixed(2)),
        });
        addFlowersAlong(lowerX, lowerX + lowerW, lowerY, randInt(rng, 2, 4));
        addFlowersAlong(upperX, upperX + upperW, upperY, randInt(rng, 3, 5));

        addHazard(
          (upperStairEnd + upperX + upperW - 40) * 0.5,
          upperStairEnd,
          upperX + upperW - 40,
          upperY,
          randInt(rng, 70, 96),
        );
        if (targetEnemyBoost >= 1 && lowerW >= 250 && rng() > 0.35) {
          addHazard(
            lowerX + lowerW * 0.4,
            lowerX + 38,
            Math.min(stairX - 18, lowerX + lowerW - 42),
            lowerY,
            randInt(rng, 64, 86),
            'wisp',
          );
        }

        cursorX = upperX + upperW;
        lastGroundY = upperY;
      } else {
        // Descending plateau drop + lower wide ruin terrace
        const dropY = clampSurfaceY(lowerY + randInt(rng, 44, 72));
        const dropX = lowerX + lowerW + randInt(rng, 58, 108);
        const dropW = randInt(rng, 340, 480);
        const dropSeg: Platform = {
          id: `g_${platIdx++}`,
          x: dropX,
          y: dropY,
          w: dropW,
          h: 190,
          kind: 'ground',
        };
        platforms.push(dropSeg);
        mainPath.push(dropSeg);
        maybeAddCheckpoint(dropX + 52, dropY, dropX + 40);

        addCollectibleArc(lowerX + lowerW + 15, dropX + 40, Math.min(lowerY, dropY) - 42, 2, 24);
        props.push({
          x: dropX + randInt(rng, 80, dropW - 80),
          y: dropY,
          kind: pick(rng, propPool),
          scale: 0.96,
        });
        addFlowersAlong(dropX, dropX + dropW, dropY, randInt(rng, 3, 5));
        addHazard(dropX + dropW * 0.55, dropX + 48, dropX + dropW - 44, dropY, randInt(rng, 72, 98));

        cursorX = dropX + dropW;
        lastGroundY = dropY;
      }
    } else if (chosen === 'floating_chain') {
      const count = randInt(rng, 2, 5);
      const curveMode = pick(rng, ['climb', 'wave', 'high_flat'] as const);
      let chainX = cursorX;
      let chainY = lastGroundY;
      const firstGap = randInt(rng, 52, 88);
      const firstIslandX = chainX + firstGap;
      const highIslands: Platform[] = [];

      let chainEnemies = 0;
      const maxChainEnemies = targetEnemyBoost >= 2 ? 3 : targetEnemyBoost >= 1 ? 2 : 1;

      for (let i = 0; i < count; i++) {
        let rawDeltaY = 0;
        if (curveMode === 'climb') {
          rawDeltaY = i < 2 ? randInt(rng, -74, -30) : randInt(rng, -58, 34);
        } else if (curveMode === 'wave') {
          rawDeltaY = i % 2 === 0 ? randInt(rng, -68, -28) : randInt(rng, 18, 52);
        } else {
          rawDeltaY = i === 0 ? randInt(rng, -72, -38) : randInt(rng, -24, 24);
        }
        const gap =
          i === 0
            ? firstGap
            : rawDeltaY < -40
              ? randInt(rng, 52, 88)
              : randInt(rng, 56, 112);
        const islY = Math.min(416, clampSurfaceY(chainY + rawDeltaY));
        const wantIslandEnemy = i >= 1 && chainEnemies < maxChainEnemies && rng() > 0.35;
        const islW = wantIslandEnemy ? randInt(rng, 168, 232) : randInt(rng, 115, 210);
        const islX = chainX + gap;

        const islPlat: Platform = {
          id: `fl_${platIdx++}`,
          x: islX,
          y: islY,
          w: islW,
          h: 34,
          kind: 'floating',
          oneWay: true,
        };
        platforms.push(islPlat);
        mainPath.push(islPlat);
        highIslands.push(islPlat);

        if (wantIslandEnemy && addPlatformHazard(islPlat, randInt(rng, 54, 80))) {
          chainEnemies++;
        }

        addCollectible(
          islX + islW * randRange(rng, 0.35, 0.65),
          islY - randInt(rng, 36, 48),
          i === count - 1 ? 'rune' : 'crystal',
        );

        chainX = islX + islW;
        chainY = islY;
      }

      // Optional lower safety meadow beneath high islands
      const safetyY = clampSurfaceY(GROUND_Y + randInt(rng, 14, 24));
      const clearIslands = highIslands.filter((isl) => isl.y + isl.h <= safetyY - 122);
      const safetyStart = clearIslands.length > 0 ? clearIslands[0].x : firstIslandX + 180;
      const safetyEnd =
        clearIslands.length > 0
          ? clearIslands[clearIslands.length - 1].x + clearIslands[clearIslands.length - 1].w
          : chainX;
      const safetyW = Math.min(560, Math.max(0, safetyEnd - safetyStart));
      const safetyX = safetyStart;
      const anyLowOverlap = highIslands.some(
        (isl) =>
          isl.x + isl.w > safetyX &&
          isl.x < safetyX + safetyW &&
          isl.y + isl.h > safetyY - 122,
      );
      if (clearIslands.length >= 1 && !anyLowOverlap && safetyW >= 320 && rng() > 0.2) {
        platforms.push({
          id: `g_safe_${platIdx++}`,
          x: safetyX,
          y: safetyY,
          w: safetyW,
          h: 150,
          kind: 'ground',
        });

        const escapeStairW = randInt(rng, 104, 142);
        const escapeStairH = randInt(rng, 50, 74);
        const escapeStairX = safetyX + safetyW - escapeStairW - randInt(rng, 18, 45);
        platforms.push({
          id: `st_${platIdx++}`,
          x: escapeStairX,
          y: safetyY - escapeStairH,
          w: escapeStairW,
          h: escapeStairH,
          kind: 'stairs',
          oneWay: true,
          stairDir: 'up',
        });

        props.push({
          x: safetyX + randInt(rng, 75, Math.max(95, escapeStairX - safetyX - 40)),
          y: safetyY,
          kind: pick(rng, propPool),
          scale: 0.92,
        });
        addFlowersAlong(safetyX, safetyX + safetyW, safetyY, randInt(rng, 3, 5));
        addHazard(
          safetyX + safetyW * 0.42,
          safetyX + 42,
          escapeStairX - 24,
          safetyY,
          randInt(rng, 76, 100),
          'sentinel',
        );
      }

      cursorX = chainX;
      lastGroundY = chainY;
    } else if (chosen === 'crouch_arch') {
      const gap = randInt(rng, 56, 108);
      const surfY = clampSurfaceY(Math.max(368, lastGroundY + randInt(rng, -52, 38)));
      const segW = randInt(rng, 560, 790);
      const segX = cursorX + gap;

      const groundSeg: Platform = {
        id: `g_${platIdx++}`,
        x: segX,
        y: surfY,
        w: segW,
        h: 190,
        kind: 'ground',
      };
      platforms.push(groundSeg);
      mainPath.push(groundSeg);
      maybeAddCheckpoint(segX + 46, surfY, segX + 36);

      const archPlacement = pick(rng, ['early', 'center', 'late'] as const);
      const archW = randInt(rng, 140, 210);
      const archX =
        archPlacement === 'early'
          ? segX + randInt(rng, 145, 195)
          : archPlacement === 'late'
            ? segX + segW - archW - randInt(rng, 175, 225)
            : segX + Math.round((segW - archW) * randRange(rng, 0.4, 0.56));

      platforms.push({
        id: `arch_${platIdx++}`,
        x: archX,
        y: surfY - 158,
        w: archW,
        h: 54,
        kind: 'arch_ceiling',
        oneWay: false,
      });
      archZones.push({ x1: archX, x2: archX + archW });

      // Optional bypass stair
      if (rng() > 0.22) {
        const preW = randInt(rng, 114, 146);
        const preX = Math.max(segX + 18, archX - preW - randInt(rng, 18, 42));
        const sH = randInt(rng, 72, 84);
        platforms.push({
          id: `st_${platIdx++}`,
          x: preX,
          y: surfY - sH,
          w: preW,
          h: sH,
          kind: 'stairs',
          oneWay: true,
          stairDir: 'up',
        });
      }

      // Upper floating perch either over or past the arch
      const postW = randInt(rng, 155, 220);
      const postX =
        archPlacement === 'late'
          ? Math.max(segX + 30, archX - postW - randInt(rng, 18, 44))
          : archX + archW + randInt(rng, 22, 54);
      const postY = surfY - randInt(rng, 148, 164);
      const postPlat: Platform = {
        id: `fl_${platIdx++}`,
        x: postX,
        y: postY,
        w: postW,
        h: 30,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(postPlat);
      if (rng() > 0.3) {
        addPlatformHazard(postPlat, randInt(rng, 58, 82), rng() > 0.5 ? 'sentinel' : 'wisp');
      }

      addCollectible(archX + archW * 0.3, surfY - 34, 'crystal');
      addCollectible(archX + archW * 0.7, surfY - 34, 'crystal');
      addCollectible(postX + postW * 0.5, postY - 38, 'rune');

      props.push({
        x: Math.min(segX + segW - 60, Math.max(segX + 60, archPlacement === 'late' ? segX + 95 : segX + segW - 85)),
        y: surfY,
        kind: pick(rng, propPool),
        scale: Number(randRange(rng, 0.85, 1.04).toFixed(2)),
      });
      addFlowersAlong(segX, segX + segW, surfY, randInt(rng, 3, 6));

      const rightSpan = segX + segW - (archX + archW + 32);
      const leftSpan = archX - 32 - (segX + 40);
      if (rightSpan >= 120) {
        addHazard(archX + archW + rightSpan * 0.5, archX + archW + 30, segX + segW - 36, surfY, randInt(rng, 70, 96));
      } else if (leftSpan >= 120) {
        addHazard(segX + 40 + leftSpan * 0.5, segX + 40, archX - 30, surfY, randInt(rng, 70, 94));
      }

      cursorX = segX + segW;
      lastGroundY = surfY;
    } else if (chosen === 'twin_tiers') {
      const gap = randInt(rng, 56, 108);
      const surfY = clampSurfaceY(Math.max(376, lastGroundY + randInt(rng, -48, 36)));
      const segW = randInt(rng, 490, 700);
      const segX = cursorX + gap;

      const groundSeg: Platform = {
        id: `g_${platIdx++}`,
        x: segX,
        y: surfY,
        w: segW,
        h: 190,
        kind: 'ground',
      };
      platforms.push(groundSeg);
      mainPath.push(groundSeg);
      maybeAddCheckpoint(segX + 46, surfY, segX + 36);

      const deckLeft = rng() > 0.45;
      const stairW = randInt(rng, 114, 158);
      const stairH = randInt(rng, 68, 82);
      const deckW = randInt(rng, 165, 240);
      const deckY = clampSurfaceY(Math.min(surfY - 148, surfY - stairH - randInt(rng, 62, 76)));
      const deckX = deckLeft
        ? segX + randInt(rng, 55, 130)
        : segX + segW - deckW - randInt(rng, 55, 125);
      const stairX = deckLeft
        ? deckX + deckW + randInt(rng, 14, 42)
        : Math.max(segX + 36, deckX - stairW - randInt(rng, 14, 42));

      const deckPlat: Platform = {
        id: `fl_${platIdx++}`,
        x: deckX,
        y: deckY,
        w: deckW,
        h: 32,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(deckPlat);
      if (rng() > 0.25 || platformEnemyCount < 2) {
        addPlatformHazard(deckPlat, randInt(rng, 58, 84), 'wisp');
      }

      platforms.push({
        id: `st_${platIdx++}`,
        x: stairX,
        y: surfY - stairH,
        w: stairW,
        h: stairH,
        kind: 'stairs',
        oneWay: true,
        stairDir: deckLeft ? 'down' : 'up',
      });

      addCollectible(deckX + deckW * 0.5, deckY - 38, 'rune');
      addCollectible(stairX + stairW * 0.5, surfY - stairH - 26, 'crystal');
      props.push({
        x: deckX + deckW * randRange(rng, 0.3, 0.7),
        y: deckY,
        kind: pick(rng, ruinProps),
        scale: 0.78,
      });
      props.push({
        x: deckLeft ? segX + segW - randInt(rng, 65, 110) : segX + randInt(rng, 65, 110),
        y: surfY,
        kind: pick(rng, propPool),
        scale: Number(randRange(rng, 0.88, 1.06).toFixed(2)),
      });
      addFlowersAlong(segX, segX + segW, surfY, randInt(rng, 3, 6));

      const openL = Math.min(deckX, stairX) - (segX + 42);
      const openR = segX + segW - (Math.max(deckX + deckW, stairX + stairW) + 24);
      if (openL >= 115) {
        addHazard(segX + 42 + openL * 0.5, segX + 42, Math.min(deckX, stairX) - 20, surfY, randInt(rng, 72, 96));
      }
      if (openR >= 115 && (openL < 115 || targetEnemyBoost >= 2)) {
        const minR = Math.max(deckX + deckW, stairX + stairW) + 24;
        addHazard(minR + openR * 0.5, minR, segX + segW - 36, surfY, randInt(rng, 76, 102), 'wisp');
      }

      cursorX = segX + segW;
      lastGroundY = surfY;
    } else if (chosen === 'sunken_basin') {
      // High entry cliff -> wide sunken basin valley with stepping pillars & enemies -> exit climb
      const entryW = randInt(rng, 210, 290);
      const entryY = clampSurfaceY(Math.min(410, lastGroundY + randInt(rng, -42, 10)));
      const entryX = cursorX + randInt(rng, 52, 98);
      const entrySeg: Platform = {
        id: `g_${platIdx++}`,
        x: entryX,
        y: entryY,
        w: entryW,
        h: 220,
        kind: 'ground',
      };
      platforms.push(entrySeg);
      mainPath.push(entrySeg);

      const basinY = clampSurfaceY(Math.min(MAX_SURFACE_Y, entryY + randInt(rng, 48, 76)));
      const basinX = entryX + entryW + randInt(rng, 56, 98);
      const basinW = randInt(rng, 500, 680);
      const basinSeg: Platform = {
        id: `g_${platIdx++}`,
        x: basinX,
        y: basinY,
        w: basinW,
        h: 170,
        kind: 'ground',
      };
      platforms.push(basinSeg);
      mainPath.push(basinSeg);
      maybeAddCheckpoint(basinX + 54, basinY, basinX + 42);

      // Stepping islands floating across upper basin for high road
      const midIslW = randInt(rng, 145, 195);
      const midIslX = basinX + Math.round((basinW - midIslW) * randRange(rng, 0.35, 0.55));
      const midIslY = clampSurfaceY(basinY - randInt(rng, 146, 162));
      const midIsl: Platform = {
        id: `fl_${platIdx++}`,
        x: midIslX,
        y: midIslY,
        w: midIslW,
        h: 30,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(midIsl);
      if (rng() > 0.35) {
        addPlatformHazard(midIsl, randInt(rng, 58, 80), 'wisp');
      }

      // Exit staircase climbing back out on the right side of the basin
      const exitStairW = randInt(rng, 110, 150);
      const exitStairH = randInt(rng, 68, 82);
      const exitStairX = basinX + basinW - exitStairW - randInt(rng, 24, 55);
      const exitStair: Platform = {
        id: `st_${platIdx++}`,
        x: exitStairX,
        y: basinY - exitStairH,
        w: exitStairW,
        h: exitStairH,
        kind: 'stairs',
        oneWay: true,
        stairDir: 'up',
      };
      platforms.push(exitStair);
      mainPath.push(exitStair);

      addCollectible(midIslX + midIslW * 0.5, midIslY - 38, 'rune');
      addCollectibleArc(basinX + 75, exitStairX - 45, basinY - 36, 2, 18);
      props.push({
        x: entryX + randInt(rng, 55, entryW - 55),
        y: entryY,
        kind: pick(rng, propPool),
        scale: 0.9,
      });
      props.push({
        x: basinX + randInt(rng, 90, Math.max(120, exitStairX - basinX - 60)),
        y: basinY,
        kind: pick(rng, ['willow_tree', 'stone_statue', 'ring_monolith']),
        scale: 1.04,
      });
      addFlowersAlong(basinX, basinX + basinW, basinY, randInt(rng, 4, 7));

      addHazard(
        basinX + (exitStairX - basinX) * 0.45,
        basinX + 44,
        exitStairX - 24,
        basinY,
        randInt(rng, 72, 98),
        'sentinel',
      );

      cursorX = basinX + basinW;
      lastGroundY = Math.max(368, exitStair.y + 12);
    } else if (chosen === 'sky_bridge') {
      // Dual-route chasm: upper sky bridge of 3 floating spans + lower hazardous floor
      const startBridgeX = cursorX + randInt(rng, 54, 88);
      const bridgeYBase = clampSurfaceY(Math.min(350, lastGroundY - randInt(rng, 48, 76)));
      const bridgeCount = randInt(rng, 3, 4);
      let bx = cursorX;
      let by = lastGroundY;
      const skySpans: Platform[] = [];

      for (let i = 0; i < bridgeCount; i++) {
        const gap = i === 0 ? startBridgeX - cursorX : randInt(rng, 56, 98);
        const targetY = i === 0 ? bridgeYBase : clampSurfaceY(by + randInt(rng, -42, 34));
        const bw = randInt(rng, 145, 210);
        const px = bx + gap;
        const p: Platform = {
          id: `fl_${platIdx++}`,
          x: px,
          y: targetY,
          w: bw,
          h: 32,
          kind: 'floating',
          oneWay: true,
        };
        platforms.push(p);
        mainPath.push(p);
        skySpans.push(p);

        if (i === 1 || (i === 2 && rng() > 0.4)) {
          addPlatformHazard(p, randInt(rng, 56, 80), 'wisp');
        }
        addCollectible(px + bw * 0.5, targetY - 38, i === Math.floor(bridgeCount / 2) ? 'rune' : 'crystal');
        bx = px + bw;
        by = targetY;
      }

      // Lower ruin floor beneath bridge for alternative combat route
      const lowFloorY = clampSurfaceY(GROUND_Y + randInt(rng, 4, 22));
      const lowFloorX = skySpans[0].x + 20;
      const lowFloorW = Math.min(620, Math.max(320, bx - lowFloorX - 20));
      const clearUnder = skySpans.every(
        (sp) => sp.x + sp.w <= lowFloorX || sp.x >= lowFloorX + lowFloorW || sp.y + sp.h <= lowFloorY - 122,
      );
      if (clearUnder && lowFloorW >= 320) {
        platforms.push({
          id: `g_${platIdx++}`,
          x: lowFloorX,
          y: lowFloorY,
          w: lowFloorW,
          h: 160,
          kind: 'ground',
        });
        const escW = randInt(rng, 108, 140);
        const escH = randInt(rng, 56, 76);
        const escX = lowFloorX + lowFloorW - escW - 22;
        platforms.push({
          id: `st_${platIdx++}`,
          x: escX,
          y: lowFloorY - escH,
          w: escW,
          h: escH,
          kind: 'stairs',
          oneWay: true,
          stairDir: 'up',
        });
        addCollectible(lowFloorX + lowFloorW * 0.45, lowFloorY - 38, 'rune');
        props.push({
          x: lowFloorX + randInt(rng, 70, 140),
          y: lowFloorY,
          kind: pick(rng, ruinProps),
          scale: 0.94,
        });
        addFlowersAlong(lowFloorX, lowFloorX + lowFloorW, lowFloorY, 4);
        addHazard(lowFloorX + lowFloorW * 0.4, lowFloorX + 40, escX - 20, lowFloorY, randInt(rng, 76, 104), 'sentinel');
      }

      cursorX = bx;
      lastGroundY = by;
    } else if (chosen === 'ruin_colonnade') {
      // 3-4 tall stone colonnade pillars/narrow islands with varied heights & hazards
      const colCount = randInt(rng, 3, 4);
      let cx = cursorX;
      let cy = lastGroundY;

      for (let i = 0; i < colCount; i++) {
        const deltaY = randInt(rng, -54, 48);
        const gap = deltaY < -35 ? randInt(rng, 54, 86) : randInt(rng, 60, 112);
        const colY = clampSurfaceY(Math.max(296, Math.min(460, cy + deltaY)));
        const colW = i === 1 || i === 2 ? randInt(rng, 185, 255) : randInt(rng, 140, 200);
        const colX = cx + gap;

        const colPlat: Platform = {
          id: `g_${platIdx++}`,
          x: colX,
          y: colY,
          w: colW,
          h: 240,
          kind: 'ground',
        };
        platforms.push(colPlat);
        mainPath.push(colPlat);

        if (i === 1) {
          maybeAddCheckpoint(colX + 42, colY, colX + 34);
        }

        if (colW >= 180 && (i % 2 === 1 || rng() > 0.45)) {
          addHazard(colX + colW * 0.5, colX + 32, colX + colW - 32, colY, randInt(rng, 66, 94));
        }

        if (rng() > 0.3) {
          props.push({
            x: colX + randInt(rng, 44, colW - 44),
            y: colY,
            kind: pick(rng, ruinProps),
            scale: Number(randRange(rng, 0.78, 0.98).toFixed(2)),
          });
        }
        addCollectible(colX + colW * 0.5, colY - 40, i === colCount - 1 ? 'rune' : 'crystal');
        addFlowersAlong(colX, colX + colW, colY, randInt(rng, 2, 4));

        cx = colX + colW;
        cy = colY;
      }

      cursorX = cx;
      lastGroundY = cy;
    } else if (chosen === 'zigzag_ascent') {
      // Dramatic vertical switchback climb & descent
      const baseW = randInt(rng, 280, 380);
      const baseY = clampSurfaceY(Math.max(410, lastGroundY + randInt(rng, -15, 28)));
      const baseX = cursorX + randInt(rng, 54, 102);

      const baseSeg: Platform = {
        id: `g_${platIdx++}`,
        x: baseX,
        y: baseY,
        w: baseW,
        h: 190,
        kind: 'ground',
      };
      platforms.push(baseSeg);
      mainPath.push(baseSeg);

      const sW = randInt(rng, 108, 144);
      const sH = randInt(rng, 66, 80);
      const sX = baseX + randInt(rng, 60, Math.max(75, baseW - sW - 30));
      const stair: Platform = {
        id: `st_${platIdx++}`,
        x: sX,
        y: baseY - sH,
        w: sW,
        h: sH,
        kind: 'stairs',
        oneWay: true,
        stairDir: 'up',
      };
      platforms.push(stair);
      mainPath.push(stair);

      const midY = clampSurfaceY(stair.y - randInt(rng, 62, 78));
      const midW = randInt(rng, 165, 220);
      const midX = sX + sW + randInt(rng, 16, 52);
      const midPlat: Platform = {
        id: `fl_${platIdx++}`,
        x: midX,
        y: midY,
        w: midW,
        h: 32,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(midPlat);
      mainPath.push(midPlat);
      addPlatformHazard(midPlat, randInt(rng, 56, 78), 'wisp');

      const highY = clampSurfaceY(midY - randInt(rng, 58, 76));
      const highW = randInt(rng, 160, 215);
      const highX = midX + midW + randInt(rng, 44, 78);
      const highPlat: Platform = {
        id: `fl_${platIdx++}`,
        x: highX,
        y: highY,
        w: highW,
        h: 32,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(highPlat);
      mainPath.push(highPlat);

      addCollectible(midX + midW * 0.5, midY - 38, 'crystal');
      addCollectible(highX + highW * 0.5, highY - 42, 'rune');
      props.push({
        x: baseX + randInt(rng, 45, Math.max(60, sX - 24)),
        y: baseY,
        kind: pick(rng, propPool),
        scale: 0.94,
      });
      addFlowersAlong(baseX, baseX + baseW, baseY, 3);

      cursorX = highX + highW;
      lastGroundY = highY;
    } else if (chosen === 'double_arch_gauntlet') {
      // Twin spaced crouch arches on a single atmospheric ruin corridor
      const gap = randInt(rng, 56, 102);
      const surfY = clampSurfaceY(Math.max(372, lastGroundY + randInt(rng, -42, 34)));
      const segW = randInt(rng, 680, 860);
      const segX = cursorX + gap;

      const groundSeg: Platform = {
        id: `g_${platIdx++}`,
        x: segX,
        y: surfY,
        w: segW,
        h: 190,
        kind: 'ground',
      };
      platforms.push(groundSeg);
      mainPath.push(groundSeg);
      maybeAddCheckpoint(segX + 46, surfY, segX + 36);

      const arch1W = randInt(rng, 125, 165);
      const arch1X = segX + randInt(rng, 115, 165);
      const arch2W = randInt(rng, 125, 165);
      const arch2X = segX + segW - arch2W - randInt(rng, 110, 170);

      platforms.push({
        id: `arch_${platIdx++}`,
        x: arch1X,
        y: surfY - 158,
        w: arch1W,
        h: 54,
        kind: 'arch_ceiling',
        oneWay: false,
      });
      archZones.push({ x1: arch1X, x2: arch1X + arch1W });

      platforms.push({
        id: `arch_${platIdx++}`,
        x: arch2X,
        y: surfY - 158,
        w: arch2W,
        h: 54,
        kind: 'arch_ceiling',
        oneWay: false,
      });
      archZones.push({ x1: arch2X, x2: arch2X + arch2W });

      // Elevated balcony floating between the two arches
      const midSpan = arch2X - (arch1X + arch1W);
      if (midSpan >= 170) {
        const balW = Math.min(200, midSpan - 36);
        const balX = arch1X + arch1W + Math.round((midSpan - balW) * 0.5);
        const balY = clampSurfaceY(surfY - randInt(rng, 148, 162));
        const balPlat: Platform = {
          id: `fl_${platIdx++}`,
          x: balX,
          y: balY,
          w: balW,
          h: 30,
          kind: 'floating',
          oneWay: true,
        };
        platforms.push(balPlat);
        addCollectible(balX + balW * 0.5, balY - 38, 'rune');
        if (rng() > 0.35) {
          addPlatformHazard(balPlat, randInt(rng, 58, 78), 'wisp');
        }
        addHazard(
          arch1X + arch1W + midSpan * 0.5,
          arch1X + arch1W + 26,
          arch2X - 26,
          surfY,
          randInt(rng, 72, 96),
          'sentinel',
        );
      }

      addCollectible(arch1X + arch1W * 0.5, surfY - 34, 'crystal');
      addCollectible(arch2X + arch2W * 0.5, surfY - 34, 'crystal');
      props.push({
        x: segX + randInt(rng, 50, 90),
        y: surfY,
        kind: pick(rng, ruinProps),
        scale: 0.9,
      });
      props.push({
        x: segX + segW - randInt(rng, 50, 88),
        y: surfY,
        kind: pick(rng, ['willow_tree', 'stone_statue']),
        scale: 0.96,
      });
      addFlowersAlong(segX, segX + segW, surfY, 6);

      cursorX = segX + segW;
      lastGroundY = surfY;
    } else if (chosen === 'split_courtyard') {
      // Wide courtyard with two flanking elevated balconies + center shrine
      const gap = randInt(rng, 56, 105);
      const surfY = clampSurfaceY(Math.max(380, lastGroundY + randInt(rng, -42, 34)));
      const segW = randInt(rng, 590, 770);
      const segX = cursorX + gap;

      const groundSeg: Platform = {
        id: `g_${platIdx++}`,
        x: segX,
        y: surfY,
        w: segW,
        h: 190,
        kind: 'ground',
      };
      platforms.push(groundSeg);
      mainPath.push(groundSeg);
      maybeAddCheckpoint(segX + 46, surfY, segX + 36);

      const leftBalW = randInt(rng, 145, 195);
      const leftBalX = segX + randInt(rng, 45, 90);
      const leftBalY = clampSurfaceY(surfY - randInt(rng, 146, 160));
      const leftBal: Platform = {
        id: `fl_${platIdx++}`,
        x: leftBalX,
        y: leftBalY,
        w: leftBalW,
        h: 30,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(leftBal);

      const rightBalW = randInt(rng, 145, 200);
      const rightBalX = segX + segW - rightBalW - randInt(rng, 45, 90);
      const rightBalY = clampSurfaceY(surfY - randInt(rng, 146, 164));
      const rightBal: Platform = {
        id: `fl_${platIdx++}`,
        x: rightBalX,
        y: rightBalY,
        w: rightBalW,
        h: 30,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(rightBal);

      // Center stair leading up toward whichever balcony is lower/closer
      const cStairW = randInt(rng, 114, 144);
      const cStairH = randInt(rng, 68, 82);
      const cStairX = segX + Math.round((segW - cStairW) * 0.5) + randInt(rng, -30, 30);
      platforms.push({
        id: `st_${platIdx++}`,
        x: cStairX,
        y: surfY - cStairH,
        w: cStairW,
        h: cStairH,
        kind: 'stairs',
        oneWay: true,
        stairDir: rng() > 0.5 ? 'up' : 'down',
      });

      if (rng() > 0.35) addPlatformHazard(leftBal, randInt(rng, 56, 78), 'wisp');
      if (rng() > 0.35) addPlatformHazard(rightBal, randInt(rng, 56, 78), 'sentinel');

      addCollectible(leftBalX + leftBalW * 0.5, leftBalY - 38, 'crystal');
      addCollectible(rightBalX + rightBalW * 0.5, rightBalY - 38, 'rune');
      props.push({
        x: cStairX + cStairW * 0.5,
        y: surfY,
        kind: pick(rng, ['willow_tree', 'stone_statue', 'ring_monolith']),
        scale: 1.02,
      });
      addFlowersAlong(segX, segX + segW, surfY, 6);

      if (cStairX - (segX + 40) >= 115) {
        addHazard(segX + 40 + (cStairX - segX - 40) * 0.5, segX + 40, cStairX - 18, surfY, randInt(rng, 70, 94));
      }
      if (segX + segW - (cStairX + cStairW + 24) >= 115) {
        const rx1 = cStairX + cStairW + 22;
        addHazard((rx1 + segX + segW - 36) * 0.5, rx1, segX + segW - 36, surfY, randInt(rng, 74, 98), 'sentinel');
      }

      cursorX = segX + segW;
      lastGroundY = surfY;
    } else {
      // 'cascading_falls': 3 descending terraces with varied widths & heights
      const tierCount = 3;
      let tx = cursorX;
      let ty = Math.min(365, lastGroundY);
      for (let t = 0; t < tierCount; t++) {
        const gap = randInt(rng, 56, 102);
        const drop = t === 0 ? randInt(rng, -24, 24) : randInt(rng, 26, 48);
        ty = clampSurfaceY(ty + drop);
        const tw = randInt(rng, 220, 320);
        const tX = tx + gap;
        const tierPlat: Platform = {
          id: `g_${platIdx++}`,
          x: tX,
          y: ty,
          w: tw,
          h: 220,
          kind: 'ground',
        };
        platforms.push(tierPlat);
        mainPath.push(tierPlat);

        if (t === 1) {
          maybeAddCheckpoint(tX + 44, ty, tX + 34);
        }
        if (t >= 1 && tw >= 225 && rng() > 0.25) {
          addHazard(tX + tw * 0.52, tX + 38, tX + tw - 38, ty, randInt(rng, 68, 95));
        }
        addCollectible(tX + tw * 0.5, ty - 38, t === 2 ? 'rune' : 'crystal');
        props.push({
          x: tX + randInt(rng, 45, tw - 45),
          y: ty,
          kind: pick(rng, propPool),
          scale: Number(randRange(rng, 0.8, 1.0).toFixed(2)),
        });
        addFlowersAlong(tX, tX + tw, ty, randInt(rng, 2, 4));

        tx = tX + tw;
      }

      cursorX = tx;
      lastGroundY = ty;
    }
  }

  // =========================================================================
  // 3. VARIED SANCTUARY FINISH APPROACH (4 distinct ending sequences)
  // =========================================================================
  const endCandidates = ALL_END_STYLES.filter((e) => !history.prevEndStyles.has(e));
  const endStyle = pick(rng, endCandidates.length > 0 ? endCandidates : ALL_END_STYLES);

  let endX = cursorX;
  let endY = lastGroundY;
  let sanctuaryY = GROUND_Y - 60;

  if (endStyle === 'sky_steps') {
    const endStepCount = randInt(rng, 2, 4);
    for (let s = 0; s < endStepCount; s++) {
      const lift = randInt(rng, 42, 70);
      const gap = lift > 45 ? randInt(rng, 54, 86) : randInt(rng, 58, 96);
      endY = clampSurfaceY(endY - lift);
      const stepW = randInt(rng, 140, 190);
      const stepX = endX + gap;
      const stepPlat: Platform = {
        id: `f_end_${platIdx++}`,
        x: stepX,
        y: endY,
        w: stepW,
        h: 34,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(stepPlat);
      mainPath.push(stepPlat);
      addCollectible(stepX + stepW * 0.5, endY - 40, s === endStepCount - 1 ? 'rune' : 'crystal');
      endX = stepX + stepW;
    }
    sanctuaryY = clampSurfaceY(Math.max(245, Math.min(385, endY + randInt(rng, -36, 36))));
  } else if (endStyle === 'grand_stair') {
    const appY = clampSurfaceY(Math.max(372, lastGroundY + randInt(rng, -30, 30)));
    const appX = endX + randInt(rng, 56, 98);
    const appW = randInt(rng, 260, 340);
    const appPlat: Platform = {
      id: `g_end_${platIdx++}`,
      x: appX,
      y: appY,
      w: appW,
      h: 210,
      kind: 'ground',
    };
    platforms.push(appPlat);
    mainPath.push(appPlat);

    const gStairW = randInt(rng, 130, 165);
    const gStairH = randInt(rng, 68, 82);
    const gStairX = appX + appW - gStairW + randInt(rng, 8, 30);
    const gStair: Platform = {
      id: `st_end_${platIdx++}`,
      x: gStairX,
      y: appY - gStairH,
      w: gStairW,
      h: gStairH,
      kind: 'stairs',
      oneWay: true,
      stairDir: 'up',
    };
    platforms.push(gStair);
    mainPath.push(gStair);
    addCollectible(gStairX + gStairW * 0.5, gStair.y - 30, 'rune');
    endX = gStairX + gStairW;
    sanctuaryY = clampSurfaceY(gStair.y - randInt(rng, 12, 42));
  } else if (endStyle === 'descending_sanctuary') {
    const stepCount = randInt(rng, 2, 3);
    for (let s = 0; s < stepCount; s++) {
      const drop = randInt(rng, 28, 52);
      const gap = randInt(rng, 58, 100);
      endY = clampSurfaceY(Math.min(440, endY + drop));
      const stepW = randInt(rng, 145, 195);
      const stepX = endX + gap;
      const stepPlat: Platform = {
        id: `f_end_${platIdx++}`,
        x: stepX,
        y: endY,
        w: stepW,
        h: 34,
        kind: 'floating',
        oneWay: true,
      };
      platforms.push(stepPlat);
      mainPath.push(stepPlat);
      addCollectible(stepX + stepW * 0.5, endY - 40, s === stepCount - 1 ? 'rune' : 'crystal');
      endX = stepX + stepW;
    }
    sanctuaryY = clampSurfaceY(Math.min(450, endY + randInt(rng, 16, 48)));
  } else {
    // 'arch_threshold'
    const thY = clampSurfaceY(Math.max(366, lastGroundY + randInt(rng, -40, 28)));
    const thX = endX + randInt(rng, 58, 100);
    const thW = randInt(rng, 320, 410);
    const thPlat: Platform = {
      id: `g_end_${platIdx++}`,
      x: thX,
      y: thY,
      w: thW,
      h: 210,
      kind: 'ground',
    };
    platforms.push(thPlat);
    mainPath.push(thPlat);
    const aW = randInt(rng, 128, 160);
    const aX = thX + Math.round((thW - aW) * 0.5);
    platforms.push({
      id: `arch_end_${platIdx++}`,
      x: aX,
      y: thY - 158,
      w: aW,
      h: 54,
      kind: 'arch_ceiling',
      oneWay: false,
    });
    archZones.push({ x1: aX, x2: aX + aW });
    addCollectible(aX + aW * 0.5, thY - 34, 'rune');
    addFlowersAlong(thX, thX + thW, thY, 4);
    endX = thX + thW;
    sanctuaryY = clampSurfaceY(thY - randInt(rng, 18, 52));
  }

  const sanctuaryX = endX + randInt(rng, 56, 98);
  const sanctuaryW = randInt(rng, 420, 520);
  const sanctuaryPlat: Platform = {
    id: 'sanctuary',
    x: sanctuaryX,
    y: sanctuaryY,
    w: sanctuaryW,
    h: 240,
    kind: 'sanctuary',
    oneWay: false,
  };
  platforms.push(sanctuaryPlat);
  mainPath.push(sanctuaryPlat);

  const goalX = sanctuaryX + Math.round(sanctuaryW * randRange(rng, 0.5, 0.62));
  const goalY = sanctuaryY;

  addCollectible(sanctuaryX + randInt(rng, 70, 120), sanctuaryY - 38, 'crystal');
  props.push({ x: goalX, y: goalY, kind: 'sanctuary_altar', scale: 1.05 });
  addFlowersAlong(sanctuaryX + 24, sanctuaryX + sanctuaryW - 24, goalY, randInt(rng, 3, 6));

  // =========================================================================
  // 4. EXPLICIT REACHABILITY VALIDATION & AUTO-BRIDGE REPAIR PASS
  // Guarantees every link from spawn to sanctuary obeys deltaX & deltaY limits!
  // =========================================================================
  for (let i = 0; i < mainPath.length - 1; i++) {
    const prev = mainPath[i];
    const curr = mainPath[i + 1];

    const prevExitY = getPlatformExitY(prev);
    const currEntryY = getPlatformEntryY(curr);
    const gapX = curr.x - (prev.x + prev.w);
    const climb = prevExitY - currEntryY;
    const maxGap = climb > 45 ? MAX_GAP_CLIMB : MAX_GAP_FLAT;

    if (gapX > maxGap || climb > MAX_JUMP_CLIMB) {
      const stepsNeeded = Math.max(
        1,
        Math.ceil(Math.max(gapX / MAX_GAP_CLIMB, climb / MAX_JUMP_CLIMB)),
      );
      const minBridgeX = prev.x + prev.w + 8;
      const maxBridgeEnd = curr.x - 8;
      const availSpan = Math.max(0, maxBridgeEnd - minBridgeX);
      const bridgeW = Math.min(108, Math.max(56, Math.floor(availSpan / stepsNeeded) - 10));

      for (let b = 1; b <= stepsNeeded; b++) {
        const frac = b / (stepsNeeded + 1);
        const rawX = Math.round(prev.x + prev.w + gapX * frac - bridgeW * 0.5);
        const bridgeX =
          availSpan >= bridgeW
            ? Math.max(minBridgeX, Math.min(maxBridgeEnd - bridgeW, rawX))
            : rawX;
        const bridgeY = clampSurfaceY(prevExitY - climb * frac);
        platforms.push({
          id: `bridge_${platIdx++}`,
          x: bridgeX,
          y: bridgeY,
          w: bridgeW,
          h: 30,
          kind: 'floating',
          oneWay: true,
        });
      }
    }
  }

  // Ensure every level features enemies patrolling on elevated floating platforms too
  if (platformEnemyCount < 2) {
    for (const plat of platforms) {
      if (platformEnemyCount >= 2) break;
      if (plat.kind !== 'floating' || plat.x < SAFE_HAZARD_MIN_X || plat.w < 140) continue;
      const alreadyOccupied = hazards.some(
        (h) => Math.abs(h.y - (plat.y - 58)) <= 24 && h.x >= plat.x && h.x <= plat.x + plat.w,
      );
      if (!alreadyOccupied) {
        addPlatformHazard(plat, randInt(rng, 58, 80));
      }
    }
  }

  // =========================================================================
  // 5. SANITIZE ALL HAZARDS AGAINST OVERLAPPING OBSTACLES (STAIRS/WALLS/ARCHES)
  // Guarantees no enemy patrol range clips into any solid object or staircase!
  // =========================================================================
  const cleanHazards: Hazard[] = [];
  for (const h of hazards) {
    const halfW = h.radius + 2;
    const halfH = h.radius + 6;
    let segMin = h.minX;
    let segMax = h.maxX;
    let valid = true;

    for (const p of platforms) {
      if (h.y + halfH <= p.y + 2 || h.y - halfH >= p.y + p.h - 2) {
        continue;
      }

      const obsLeft = Math.round(p.x - halfW - 2);
      const obsRight = Math.round(p.x + p.w + halfW + 2);
      if (obsRight <= segMin || obsLeft >= segMax) {
        continue;
      }

      const leftSpan = Math.min(segMax, obsLeft) - segMin;
      const rightSpan = segMax - Math.max(segMin, obsRight);
      if (leftSpan >= rightSpan && leftSpan >= 64) {
        segMax = Math.min(segMax, obsLeft);
      } else if (rightSpan >= 64) {
        segMin = Math.max(segMin, obsRight);
      } else {
        valid = false;
        break;
      }
    }

    if (!valid || segMax - segMin < 64) continue;
    cleanHazards.push({
      ...h,
      minX: segMin,
      maxX: segMax,
      x: Math.max(segMin + 6, Math.min(segMax - 6, h.x)),
    });
  }

  // Ensure every regular level features both thicker-HP guardians (iron_guardian & frost_knight)
  const ensureHeavyEnemy = (targetKind: 'iron_guardian' | 'frost_knight') => {
    if (cleanHazards.some((h) => h.kind === targetKind)) return;
    const candidate = cleanHazards.find(
      (h) => h.maxHp === 15 && h.maxX - h.minX >= 100,
    ) ?? cleanHazards.find((h) => h.maxHp === 15);
    if (!candidate) return;
    const profile = getEnemyProfile(targetKind);
    candidate.kind = targetKind;
    candidate.hp = profile.hp;
    candidate.maxHp = profile.hp;
    candidate.radius = profile.radius;
    candidate.vx = Math.sign(candidate.vx || 1) * Math.max(42, Math.round(Math.abs(candidate.vx) * profile.speedMult));
  };
  ensureHeavyEnemy('iron_guardian');
  ensureHeavyEnemy('frost_knight');

  const signature = `${spawnStyle}|${usedArchetypes[0] ?? 'none'}|${endStyle}|${usedArchetypes.join(',')}`;

  return {
    biome: pickBiomeForLevel(loopNumber),
    platforms,
    collectibles,
    hazards: cleanHazards,
    checkpoints,
    props,
    flowers,
    goalX,
    goalY,
    spawnX: SAFE_SPAWN_X,
    spawnY,
    worldWidth: sanctuaryX + sanctuaryW + 140,
    layoutSeed: seed,
    signature,
  };
}

// Keep backward-compatible alias if imported elsewhere
export const createLevelBlueprint = generateLevel;
