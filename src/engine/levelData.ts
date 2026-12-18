import type {
  BiomeId,
  Checkpoint,
  Collectible,
  FlowerPatch,
  Hazard,
  Platform,
  WorldProp,
} from '../types/game';

export const DEFAULT_WORLD_WIDTH = 5120;
export const GROUND_Y = 448; // Logical Y of the main grass meadow surface (on 540px logical height)

// Physics reachability limits derived from GameEngine (JUMP_VELOCITY = -660, GRAVITY = 1580, MAX_RUN_SPEED = 265)
const MIN_SURFACE_Y = 212;
const MAX_SURFACE_Y = 472;
const MAX_JUMP_CLIMB = 86; // Jump apex is ~138px; 86px leaves generous margin
const MAX_GAP_FLAT = 122;
const MAX_GAP_CLIMB = 94;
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
  const nonBossIdx = Math.max(0, loopNumber - 1 - Math.floor((loopNumber - 1) / 5));
  return SCENIC_BIOMES[nonBossIdx % SCENIC_BIOMES.length];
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
  isBossLevel?: boolean;
  arenaMinX?: number;
  arenaMaxX?: number;
  bossSpawnX?: number;
  bossSpawnY?: number;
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

type SegmentArchetype =
  | 'stair_terrace'
  | 'floating_chain'
  | 'crouch_arch'
  | 'stepped_plateau'
  | 'twin_tiers';

/**
 * Generates a dedicated Stone Golem boss arena every 5th level (5, 10, 15, ...),
 * and a randomized, jump-validated level layout with regular enemies on all other levels.
 */
export function generateLevel(loopNumber = 1, variationSeed?: number): LevelBlueprint {
  const effectiveSeed =
    variationSeed !== undefined
      ? variationSeed
      : (Date.now() ^ (loopNumber * 2654435761)) >>> 0;
  const rng = createPrng((effectiveSeed ^ (loopNumber * 7919)) >>> 0);

  if (loopNumber % 5 === 0) {
    const arenaW = 1540;
    const bossPlatforms: Platform[] = [
      {
        id: 'boss_arena_ground',
        x: 0,
        y: GROUND_Y,
        w: arenaW,
        h: 190,
        kind: 'ground',
      },
      {
        id: 'boss_plat_left',
        x: 240,
        y: 292,
        w: 170,
        h: 32,
        kind: 'floating',
        oneWay: true,
      },
      {
        id: 'boss_plat_center',
        x: 685,
        y: 256,
        w: 170,
        h: 32,
        kind: 'floating',
        oneWay: true,
      },
      {
        id: 'boss_plat_right',
        x: 1130,
        y: 292,
        w: 170,
        h: 32,
        kind: 'floating',
        oneWay: true,
      },
    ];

    const bossCollectibles: Collectible[] = [
      { id: 'bc1', x: 325, y: 252, kind: 'crystal', collected: false, bobOffset: 0.4 },
      { id: 'bc2', x: 770, y: 216, kind: 'rune', collected: false, bobOffset: 1.2 },
      { id: 'bc3', x: 1215, y: 252, kind: 'crystal', collected: false, bobOffset: 2.1 },
    ];

    const bossProps: WorldProp[] = [
      { x: 105, y: GROUND_Y, kind: 'willow_tree', scale: 0.96 },
      { x: 480, y: GROUND_Y, kind: 'ring_monolith', scale: 0.92 },
      { x: 770, y: GROUND_Y, kind: 'stone_statue', scale: 1.05 },
      { x: 1050, y: GROUND_Y, kind: 'tilted_tablet', scale: 0.9 },
      { x: 1410, y: GROUND_Y, kind: 'willow_tree', scale: 0.98 },
    ];

    const bossFlowers: FlowerPatch[] = [];
    const colors: Array<'white' | 'blue' | 'gold'> = ['white', 'blue', 'gold'];
    for (let x = 70; x < arenaW - 70; x += 115) {
      bossFlowers.push({
        x: x + randInt(rng, 0, 45),
        y: GROUND_Y,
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
      goalY: GROUND_Y,
      spawnX: 180,
      spawnY: GROUND_Y,
      worldWidth: arenaW,
      isBossLevel: true,
      arenaMinX: 180,
      arenaMaxX: arenaW - 140,
      bossSpawnX: 1040,
      bossSpawnY: GROUND_Y,
    };
  }

  const platforms: Platform[] = [];
  const mainPath: Platform[] = [];
  const archZones: Array<{ x1: number; x2: number }> = [];
  const collectibles: Collectible[] = [];
  const hazards: Hazard[] = [];
  const checkpoints: Checkpoint[] = [];
  const props: WorldProp[] = [];
  const flowers: FlowerPatch[] = [];

  const speedScale = 1 + Math.min(0.8, (loopNumber - 1) * 0.12);
  const targetEnemyBoost = Math.min(5, Math.max(0, loopNumber - 1));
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

  const overlapsArch = (minX: number, maxX: number): boolean => {
    return archZones.some((az) => maxX > az.x1 - 22 && minX < az.x2 + 22);
  };

  let platformEnemyCount = 0;

  const addHazard = (
    x: number,
    minX: number,
    maxX: number,
    surfaceY: number,
    baseSpeed: number,
    kind?: 'wisp' | 'sentinel',
    ignoreArchCheck = false,
  ) => {
    const safeMin = Math.max(SAFE_HAZARD_MIN_X, Math.round(minX));
    const safeMax = Math.round(maxX);
    if (safeMax - safeMin < 80) return;
    if (!ignoreArchCheck && overlapsArch(safeMin, safeMax)) return;

    const clampedX = Math.max(safeMin + 12, Math.min(safeMax - 12, Math.round(x)));
    const dir = rng() > 0.5 ? 1 : -1;
    hazards.push({
      id: `h${hazIdx++}`,
      x: clampedX,
      y: Math.round(surfaceY - 58),
      minX: safeMin,
      maxX: safeMax,
      vx: Math.round(baseSpeed * speedScale) * dir,
      radius: 20,
      kind: kind ?? (rng() > 0.5 ? 'sentinel' : 'wisp'),
      phase: Number((rng() * 3.14).toFixed(2)),
    });
  };

  const addPlatformHazard = (
    plat: Platform,
    baseSpeed: number,
    kind?: 'wisp' | 'sentinel',
  ): boolean => {
    if (plat.kind !== 'floating') return false;
    if (plat.x < SAFE_HAZARD_MIN_X) return false;
    const minX = Math.round(plat.x + 36);
    const maxX = Math.round(plat.x + plat.w - 24);
    if (maxX - minX < 80) return false;

    const before = hazards.length;
    addHazard(
      Math.round((minX + maxX) * 0.55),
      minX,
      maxX,
      plat.y,
      baseSpeed,
      kind,
      true,
    );
    if (hazards.length > before) {
      platformEnemyCount++;
      return true;
    }
    return false;
  };

  const addFlowersAlong = (startX: number, endX: number, surfaceY: number, count: number) => {
    if (endX - startX < 64) return;
    const colors: Array<'white' | 'blue' | 'gold'> = ['white', 'blue', 'gold'];
    for (let i = 0; i < count; i++) {
      flowers.push({
        x: Math.round(randRange(rng, startX + 24, endX - 24)),
        y: surfaceY,
        color: pick(rng, colors),
      });
    }
  };

  const propPool: WorldProp['kind'][] = ['ring_monolith', 'stone_statue', 'tilted_tablet', 'rune_pillar'];

  // =========================================================================
  // 1. GUARANTEED SAFE SPAWN ZONE (x: 0 .. spawnW, player spawns at x = 200)
  // Right after spawnW (~450..560), randomized terrain immediately starts!
  // =========================================================================
  const spawnW = randInt(rng, 450, 560);
  const spawnGround: Platform = {
    id: 'g_spawn',
    x: 0,
    y: GROUND_Y,
    w: spawnW,
    h: 170,
    kind: 'ground',
  };
  platforms.push(spawnGround);
  mainPath.push(spawnGround);

  props.push({
    x: randInt(rng, 85, 145),
    y: GROUND_Y,
    kind: pick(rng, propPool),
    scale: Number(randRange(rng, 0.85, 1.02).toFixed(2)),
  });
  props.push({
    x: randInt(rng, 290, Math.min(390, spawnW - 80)),
    y: GROUND_Y,
    kind: pick(rng, ['willow_tree', 'stone_statue', 'ring_monolith']),
    scale: Number(randRange(rng, 0.82, 0.96).toFixed(2)),
  });
  addCollectible(randInt(rng, 330, spawnW - 55), GROUND_Y - 38, 'crystal');
  addFlowersAlong(40, spawnW - 20, GROUND_Y, randInt(rng, 3, 5));

  // =========================================================================
  // 2. PROCEDURAL CHAIN OF RANDOMIZED PLATFORMS, STAIRS, ARCHES & ENEMIES
  // =========================================================================
  const targetEndX = randInt(rng, 3850, 4450);
  let cursorX = spawnW;
  let lastGroundY = GROUND_Y;
  let lastArchetype: SegmentArchetype | null = null;
  let segCount = 0;
  let cpIdx = 1;
  let nextCheckpointTarget = randInt(rng, 1300, 1550);

  const allArchetypes: SegmentArchetype[] = [
    'stair_terrace',
    'floating_chain',
    'crouch_arch',
    'stepped_plateau',
    'twin_tiers',
  ];

  // Guarantee at least one stair early on so the player sees randomized stairs quickly
  while (cursorX < targetEndX) {
    const candidates = allArchetypes.filter((t) => t !== lastArchetype);
    const chosen: SegmentArchetype =
      segCount === 0
        ? pick(rng, ['stair_terrace', 'stepped_plateau', 'floating_chain'])
        : pick(rng, candidates);
    lastArchetype = chosen;
    segCount++;

    if (chosen === 'stair_terrace') {
      const gap = segCount === 1 ? randInt(rng, 52, 92) : randInt(rng, 58, 112);
      const stepDeltaY = randInt(rng, -56, 32);
      const surfY = clampSurfaceY(Math.max(372, lastGroundY + stepDeltaY));
      const segW = randInt(rng, 440, 640);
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

      if (segX >= nextCheckpointTarget && cpIdx <= 3) {
        const cpX = segX + 46;
        checkpoints.push({ id: `cp${cpIdx++}`, x: cpX, y: surfY, activated: false });
        props.push({ x: cpX, y: surfY, kind: 'rune_pillar', scale: 1 });
        nextCheckpointTarget = segX + randInt(rng, 1250, 1500);
      }

      // Randomized Staircase placed dynamically along this ground span
      const stairW = randInt(rng, 114, 158);
      const stairH = randInt(rng, 68, 82);
      const stairX = segX + randInt(rng, 75, Math.max(95, segW - stairW - 220));
      const stairDir: 'up' | 'down' = rng() > 0.28 ? 'up' : 'down';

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

      // Randomized Floating Terrace positioned strictly above standing head height (bottom <= surfY - 118)
      // while staying within easy jump reach (<= 80px) from the top of the stairs
      const terraceW = randInt(rng, 160, 245);
      const terraceY = clampSurfaceY(Math.min(surfY - 150, stairPlat.y - randInt(rng, 68, 80)));
      const terraceX =
        stairDir === 'up'
          ? stairX + stairW + randInt(rng, -12, 48)
          : Math.max(segX + 20, stairX - terraceW + randInt(rng, -36, 16));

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
        addPlatformHazard(terracePlat, randInt(rng, 58, 78), 'wisp');
      }

      addCollectible(stairX + stairW * 0.5, stairPlat.y - 26, 'crystal');
      addCollectible(terraceX + terraceW * 0.5, terraceY - 38, rng() > 0.4 ? 'rune' : 'crystal');

      if (rng() > 0.35) {
        props.push({
          x: terraceX + randInt(rng, 40, terraceW - 40),
          y: terraceY,
          kind: pick(rng, ['ring_monolith', 'tilted_tablet']),
          scale: 0.78,
        });
      }
      props.push({
        x: segX + segW - randInt(rng, 55, 110),
        y: surfY,
        kind: pick(rng, ['willow_tree', 'stone_statue', 'ring_monolith']),
        scale: Number(randRange(rng, 0.85, 1.02).toFixed(2)),
      });
      addFlowersAlong(segX, segX + segW, surfY, randInt(rng, 3, 6));

      // Enemy patrolling open space after or before stairs
      const rightOpenSpan = segX + segW - (stairX + stairW + 24);
      if (rightOpenSpan >= 120) {
        addHazard(
          stairX + stairW + rightOpenSpan * 0.5,
          stairX + stairW + 24,
          segX + segW - 36,
          surfY,
          randInt(rng, 70, 92),
        );
      } else if (stairX - (segX + 55) >= 120) {
        addHazard(
          (segX + 55 + stairX) * 0.5,
          segX + 55,
          stairX - 18,
          surfY,
          randInt(rng, 68, 88),
        );
      }

      cursorX = segX + segW;
      lastGroundY = surfY;
    } else if (chosen === 'stepped_plateau') {
      // Lower entry span + ascending staircase climbing onto an elevated solid plateau (or vice versa)
      const lowerW = randInt(rng, 250, 360);
      const lowerY = clampSurfaceY(Math.max(395, lastGroundY + randInt(rng, -24, 24)));
      const lowerX = cursorX + randInt(rng, 56, 108);

      const lowerSeg: Platform = {
        id: `g_${platIdx++}`,
        x: lowerX,
        y: lowerY,
        w: lowerW,
        h: 190,
        kind: 'ground',
      };
      platforms.push(lowerSeg);
      mainPath.push(lowerSeg);

      const stairW = randInt(rng, 105, 150);
      const stairH = randInt(rng, 48, 76);
      const stairX = lowerX + lowerW - stairW + randInt(rng, 10, 48);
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

      const upperY = clampSurfaceY(Math.max(372, stairPlat.y - randInt(rng, -4, 34)));
      const upperX = stairX + stairW + randInt(rng, 18, 66);
      const upperW = randInt(rng, 320, 480);

      const upperSeg: Platform = {
        id: `g_${platIdx++}`,
        x: upperX,
        y: upperY,
        w: upperW,
        h: 220,
        kind: 'ground',
      };
      platforms.push(upperSeg);
      mainPath.push(upperSeg);

      if (upperX >= nextCheckpointTarget && cpIdx <= 3) {
        const cpX = upperX + 46;
        checkpoints.push({ id: `cp${cpIdx++}`, x: cpX, y: upperY, activated: false });
        props.push({ x: cpX, y: upperY, kind: 'rune_pillar', scale: 1 });
        nextCheckpointTarget = upperX + randInt(rng, 1250, 1500);
      }

      // Optional upper bonus terrace reached via its own stairs (keeps floating bottom >= 120px above upperY)
      let upperStairEnd = upperX + 48;
      if (rng() > 0.45 && upperW >= 400 && upperY >= 372) {
        const bStairW = randInt(rng, 98, 124);
        const bStairH = randInt(rng, 68, 80);
        const bStairX = upperX + randInt(rng, 48, 95);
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
        upperStairEnd = bStairX + bStairW + 26;

        const bonusW = randInt(rng, 155, 200);
        const bonusX = bStairX + bStairW + randInt(rng, 8, 36);
        const bonusY = clampSurfaceY(upperY - randInt(rng, 150, 158));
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
          addPlatformHazard(bonusPlat, randInt(rng, 56, 74), 'sentinel');
        }
        addCollectible(bonusX + bonusW * 0.5, bonusY - 38, 'rune');
      }

      addCollectible(stairX + stairW * 0.55, stairPlat.y - 26, 'crystal');
      addCollectible(upperX + upperW * 0.65, upperY - 38, 'crystal');
      props.push({
        x: lowerX + randInt(rng, 50, Math.max(65, lowerW - 110)),
        y: lowerY,
        kind: pick(rng, propPool),
        scale: 0.92,
      });
      props.push({
        x: upperX + randInt(rng, 90, upperW - 70),
        y: upperY,
        kind: pick(rng, ['willow_tree', 'stone_statue', 'ring_monolith']),
        scale: 0.95,
      });
      addFlowersAlong(lowerX, lowerX + lowerW, lowerY, 3);
      addFlowersAlong(upperX, upperX + upperW, upperY, 4);

      addHazard(
        (upperStairEnd + upperX + upperW - 42) * 0.5,
        upperStairEnd,
        upperX + upperW - 42,
        upperY,
        randInt(rng, 72, 94),
      );
      if (targetEnemyBoost >= 1 && lowerW >= 260) {
        addHazard(
          lowerX + lowerW * 0.4,
          lowerX + 38,
          Math.min(stairX - 18, lowerX + lowerW - 45),
          lowerY,
          68,
          'wisp',
        );
      }

      cursorX = upperX + upperW;
      lastGroundY = upperY;
    } else if (chosen === 'floating_chain') {
      // Sequence of 2..4 randomized floating islands with varied width, height, and gap
      const count = randInt(rng, 2, 4);
      let chainX = cursorX;
      let chainY = lastGroundY;
      const firstGap = randInt(rng, 52, 86);
      const firstIslandX = chainX + firstGap;
      const highIslands: Platform[] = [];

      let chainEnemies = 0;
      const maxChainEnemies = targetEnemyBoost >= 1 ? 2 : 1;

      for (let i = 0; i < count; i++) {
        const rawDeltaY = i < 2 ? randInt(rng, -76, -32) : randInt(rng, -64, 36);
        const gap = i === 0
          ? firstGap
          : rawDeltaY < -42
            ? randInt(rng, 52, 88)
            : randInt(rng, 58, 108);
        const islY = Math.min(410, clampSurfaceY(chainY + rawDeltaY));
        const wantIslandEnemy = i >= 1 && chainEnemies < maxChainEnemies && (i === 1 || rng() > 0.4);
        const islW = wantIslandEnemy ? randInt(rng, 168, 224) : randInt(rng, 130, 210);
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

        if (wantIslandEnemy && addPlatformHazard(islPlat, randInt(rng, 54, 76))) {
          chainEnemies++;
        }

        addCollectible(
          islX + islW * 0.5,
          islY - 40,
          i === count - 1 ? 'rune' : 'crystal',
        );

        chainX = islX + islW;
        chainY = islY;
      }

      // Lower safety meadow only beneath islands high enough (>= 152px above safety ground) so standing never clips
      const safetyY = clampSurfaceY(GROUND_Y + 22);
      const clearIslands = highIslands.filter((isl) => isl.y + isl.h <= safetyY - 118);
      const safetyStart = clearIslands.length > 0 ? clearIslands[0].x : firstIslandX + 180;
      const safetyEnd = clearIslands.length > 0 ? clearIslands[clearIslands.length - 1].x + clearIslands[clearIslands.length - 1].w : chainX;
      const safetyW = Math.min(540, Math.max(0, safetyEnd - safetyStart));
      const safetyX = safetyStart;
      const anyLowOverlap = highIslands.some(
        (isl) =>
          isl.x + isl.w > safetyX &&
          isl.x < safetyX + safetyW &&
          isl.y + isl.h > safetyY - 118,
      );
      if (clearIslands.length >= 1 && !anyLowOverlap && safetyW >= 320 && safetyY <= MAX_SURFACE_Y) {
        platforms.push({
          id: `g_safe_${platIdx++}`,
          x: safetyX,
          y: safetyY,
          w: safetyW,
          h: 150,
          kind: 'ground',
        });

        const escapeStairW = randInt(rng, 104, 142);
        const escapeStairH = randInt(rng, 48, 72);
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
          x: safetyX + randInt(rng, 80, Math.max(100, escapeStairX - safetyX - 40)),
          y: safetyY,
          kind: pick(rng, propPool),
          scale: 0.92,
        });
        addFlowersAlong(safetyX, safetyX + safetyW, safetyY, 4);

        addHazard(
          safetyX + safetyW * 0.42,
          safetyX + 42,
          escapeStairX - 24,
          safetyY,
          randInt(rng, 78, 98),
          'sentinel',
        );
      }

      cursorX = chainX;
      lastGroundY = chainY;
    } else if (chosen === 'crouch_arch') {
      // Ground span with low ancient arch (exact 98px clearance: crouch 86px passes, standing 114px blocked)
      const gap = randInt(rng, 58, 106);
      const surfY = clampSurfaceY(Math.max(372, lastGroundY + randInt(rng, -50, 35)));
      const segW = randInt(rng, 580, 780);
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

      if (segX >= nextCheckpointTarget && cpIdx <= 3) {
        const cpX = segX + 46;
        checkpoints.push({ id: `cp${cpIdx++}`, x: cpX, y: surfY, activated: false });
        props.push({ x: cpX, y: surfY, kind: 'rune_pillar', scale: 1 });
        nextCheckpointTarget = segX + randInt(rng, 1250, 1500);
      }

      // Ancient crouch arch: bottom at surfY - 104 (clears all crouch frames 73-92px; blocks standing 118px cleanly)
      const archW = randInt(rng, 145, 200);
      const archX = segX + randInt(rng, 185, Math.max(205, segW - archW - 220));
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

      // Staircase before arch so player can crouch underneath OR climb over the arch
      const preW = randInt(rng, 120, 152);
      const preX = Math.max(segX + 24, archX - preW - randInt(rng, 22, 44));
      const sH = randInt(rng, 74, 84);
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

      // Post floating platform strictly above standing character height (bottom <= surfY - 120)
      const postW = randInt(rng, 160, 215);
      const postX = archX + archW + randInt(rng, 28, 54);
      const postY = surfY - randInt(rng, 150, 162);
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
      if (rng() > 0.32) {
        addPlatformHazard(postPlat, randInt(rng, 56, 76), 'sentinel');
      }

      addCollectible(archX + archW * 0.32, surfY - 34, 'crystal');
      addCollectible(archX + archW * 0.68, surfY - 34, 'crystal');
      addCollectible(postX + postW * 0.5, postY - 38, 'rune');

      props.push({
        x: Math.min(segX + segW - 65, postX + postW + 30),
        y: surfY,
        kind: pick(rng, ['willow_tree', 'stone_statue']),
        scale: 0.92,
      });
      addFlowersAlong(segX, segX + segW, surfY, 5);

      const postSpan = segX + segW - (archX + archW + 32);
      if (postSpan >= 120) {
        addHazard(
          archX + archW + postSpan * 0.55,
          archX + archW + 32,
          segX + segW - 40,
          surfY,
          randInt(rng, 72, 94),
        );
      }

      cursorX = segX + segW;
      lastGroundY = surfY;
    } else {
      // 'twin_tiers': Split elevated bridge + lower floor linked by stairs & floating step
      const gap = randInt(rng, 58, 105);
      const surfY = clampSurfaceY(Math.max(380, lastGroundY + randInt(rng, -45, 35)));
      const segW = randInt(rng, 500, 680);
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

      if (segX >= nextCheckpointTarget && cpIdx <= 3) {
        const cpX = segX + 46;
        checkpoints.push({ id: `cp${cpIdx++}`, x: cpX, y: surfY, activated: false });
        props.push({ x: cpX, y: surfY, kind: 'rune_pillar', scale: 1 });
        nextCheckpointTarget = segX + randInt(rng, 1250, 1500);
      }

      // Mid floating deck strictly above standing head height (bottom <= surfY - 118), reached via tall stairs
      const stairW = randInt(rng, 116, 158);
      const stairH = randInt(rng, 68, 82);
      const deckW = randInt(rng, 165, 235);
      const deckY = clampSurfaceY(Math.min(surfY - 150, surfY - stairH - randInt(rng, 64, 76)));
      const deckX = segX + randInt(rng, 65, 130);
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
      if (rng() > 0.28 || platformEnemyCount < 2) {
        addPlatformHazard(deckPlat, randInt(rng, 58, 80), 'wisp');
      }

      const stairX = deckX + deckW + randInt(rng, 14, 44);
      platforms.push({
        id: `st_${platIdx++}`,
        x: stairX,
        y: surfY - stairH,
        w: stairW,
        h: stairH,
        kind: 'stairs',
        oneWay: true,
        stairDir: rng() > 0.5 ? 'down' : 'up',
      });

      addCollectible(deckX + deckW * 0.5, deckY - 38, 'rune');
      addCollectible(stairX + stairW * 0.5, surfY - stairH - 26, 'crystal');
      props.push({
        x: deckX + deckW * 0.5,
        y: deckY,
        kind: pick(rng, ['ring_monolith', 'tilted_tablet']),
        scale: 0.78,
      });
      props.push({
        x: segX + segW - randInt(rng, 65, 115),
        y: surfY,
        kind: pick(rng, propPool),
        scale: 1,
      });
      addFlowersAlong(segX, segX + segW, surfY, 5);

      addHazard(
        segX + segW * 0.45,
        segX + 50,
        Math.max(segX + 180, stairX - 20),
        surfY,
        randInt(rng, 74, 96),
      );
      if (targetEnemyBoost >= 2 && segX + segW - (stairX + stairW + 25) >= 115) {
        addHazard(
          (stairX + stairW + segX + segW) * 0.5,
          stairX + stairW + 20,
          segX + segW - 35,
          surfY,
          randInt(rng, 82, 104),
          'wisp',
        );
      }

      cursorX = segX + segW;
      lastGroundY = surfY;
    }
  }

  // =========================================================================
  // 3. FINAL RANDOMIZED ASCENT & SANCTUARY FINISH PORTAL
  // =========================================================================
  const endStepCount = randInt(rng, 2, 3);
  let endX = cursorX;
  let endY = lastGroundY;

  for (let s = 0; s < endStepCount; s++) {
    const lift = randInt(rng, 44, 72);
    const gap = lift > 45 ? randInt(rng, 54, 88) : randInt(rng, 58, 96);
    endY = clampSurfaceY(endY - lift);
    const stepW = randInt(rng, 145, 190);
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

  const sanctuaryY = clampSurfaceY(Math.max(255, Math.min(395, endY + randInt(rng, -40, 40))));
  const sanctuaryX = endX + randInt(rng, 58, 98);
  const sanctuaryW = randInt(rng, 430, 500);
  const sanctuaryPlat: Platform = {
    id: 'sanctuary',
    x: sanctuaryX,
    y: sanctuaryY,
    w: sanctuaryW,
    h: 220,
    kind: 'sanctuary',
    oneWay: false,
  };
  platforms.push(sanctuaryPlat);
  mainPath.push(sanctuaryPlat);

  const goalX = sanctuaryX + Math.round(sanctuaryW * 0.55);
  const goalY = sanctuaryY;

  addCollectible(sanctuaryX + 95, sanctuaryY - 38, 'crystal');
  props.push({ x: goalX, y: goalY, kind: 'sanctuary_altar', scale: 1.05 });
  addFlowersAlong(sanctuaryX + 24, sanctuaryX + sanctuaryW - 24, goalY, 4);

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
      const bridgeW = Math.min(104, Math.max(56, Math.floor(availSpan / stepsNeeded) - 10));

      for (let b = 1; b <= stepsNeeded; b++) {
        const frac = b / (stepsNeeded + 1);
        const rawX = Math.round(prev.x + prev.w + gapX * frac - bridgeW * 0.5);
        const bridgeX = availSpan >= bridgeW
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

  // Ensure every loop features enemies patrolling on top of elevated floating platforms
  if (platformEnemyCount < 2) {
    for (const plat of platforms) {
      if (platformEnemyCount >= 2) break;
      if (plat.kind !== 'floating' || plat.x < SAFE_HAZARD_MIN_X || plat.w < 145) continue;
      const alreadyOccupied = hazards.some(
        (h) => Math.abs(h.y - (plat.y - 58)) <= 10 && h.x >= plat.x && h.x <= plat.x + plat.w,
      );
      if (!alreadyOccupied) {
        addPlatformHazard(plat, randInt(rng, 58, 78));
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
    spawnY: GROUND_Y,
    worldWidth: sanctuaryX + sanctuaryW + 140,
  };
}

// Keep backward-compatible alias if imported elsewhere
export const createLevelBlueprint = generateLevel;
