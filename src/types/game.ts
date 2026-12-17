export type AnimationName = 'idle' | 'jalan' | 'lompat' | 'jongkok' | 'jongkokJalan' | 'serangan';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_COMPLETE' | 'GAME_OVER';

export interface AnimationDef {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

export interface SpriteConfig {
  frameWidth: number;
  frameHeight: number;
  pivot: [number, number];
  animations: Record<'idle' | 'jalan' | 'lompat' | 'jongkok', AnimationDef>;
}

export interface AttackFrameDef {
  index: number;
  x: number;
  y: number;
  durasiMs: number;
}

export interface SeranganConfig {
  skala: number;
  serangan: {
    gambar: string;
    lebarFrame: number;
    tinggiFrame: number;
    pivot: [number, number];
    loop: boolean;
    frames: AttackFrameDef[];
    tembak: {
      diFrame: number;
      offset: [number, number];
    };
  };
  bolaApi: {
    gambar: string;
    lebarFrame: number;
    tinggiFrame: number;
    pivot: [number, number];
    kecepatan: number;
    loop: boolean;
    tahanFrameTerakhir: boolean;
    frames: AttackFrameDef[];
  };
  ledakan: {
    gambar: string;
    lebarFrame: number;
    tinggiFrame: number;
    pivot: [number, number];
    loop: boolean;
    frames: AttackFrameDef[];
  };
}

export interface LoadedAttackAssets {
  config: SeranganConfig;
  seranganFrames: HTMLCanvasElement[];
  bolaApiFrames: HTMLCanvasElement[];
  ledakanFrames: HTMLCanvasElement[];
  usingFallbackBolaApi: boolean;
}

export interface JongkokJalanFrameDef {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface JongkokJalanConfig {
  gambar: string;
  lebarFrame: number;
  tinggiFrame: number;
  pivot: [number, number];
  skala: number;
  animasi: {
    jongkokJalan: {
      loop: boolean;
      fps: number;
      urutan: number[];
    };
  };
  frames: JongkokJalanFrameDef[];
}

export interface LoadedCrouchWalkAssets {
  config: JongkokJalanConfig;
  frames: HTMLCanvasElement[];
  cleanedBackground: boolean;
}

export interface LoadedSpriteAssets {
  config: SpriteConfig;
  frames: Record<'idle' | 'jalan' | 'lompat' | 'jongkok', HTMLCanvasElement[]>;
  cleanedBackground: boolean;
  attack: LoadedAttackAssets;
  crouchWalk: LoadedCrouchWalkAssets;
  creatorLogoCanvas: HTMLCanvasElement | null;
}

export interface FireballEntity {
  id: number;
  x: number;
  y: number;
  spawnX: number;
  dir: 1 | -1;
  frameIndex: number;
  frameElapsedMs: number;
}

export interface ExplosionEntity {
  id: number;
  x: number;
  y: number;
  dir: 1 | -1;
  frameIndex: number;
  frameElapsedMs: number;
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'floating' | 'stairs' | 'arch_ceiling' | 'sanctuary';
  oneWay?: boolean;
  stairDir?: 'up' | 'down';
  seed?: number;
}

export interface Collectible {
  id: string;
  x: number;
  y: number;
  kind: 'crystal' | 'rune';
  collected: boolean;
  bobOffset: number;
}

export interface Hazard {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  vx: number;
  radius: number;
  kind: 'wisp' | 'sentinel';
  phase: number;
}

export interface Checkpoint {
  id: string;
  x: number;
  y: number;
  activated: boolean;
}

export interface WorldProp {
  x: number;
  y: number;
  kind:
    | 'willow_tree'
    | 'ring_monolith'
    | 'rune_pillar'
    | 'tilted_tablet'
    | 'stone_statue'
    | 'arch_pillar'
    | 'sanctuary_altar';
  scale?: number;
}

export interface FlowerPatch {
  x: number;
  y: number;
  color: 'white' | 'blue' | 'gold';
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface HudSnapshot {
  loopCount: number;
  energy: number;
  maxEnergy: number;
  relics: number;
  totalRelics: number;
  progressPct: number;
  elapsedSeconds: number;
  checkpointIndex: number;
  defeatedHazards: number;
}

export interface DebugSnapshot {
  loopCount: number;
  anim: AnimationName;
  frameIndex: number;
  totalFrames: number;
  fps: number;
  loop: boolean;
  facing: 'right' | 'left';
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  crouching: boolean;
  pivot: [number, number];
  frameWidth: number;
  frameHeight: number;
  cleanedBackground: boolean;
  activeFireballs: number;
  attackScale: number;
}

export interface DebugOptions {
  showPivot: boolean;
  showHitbox: boolean;
  manualMode: boolean;
  forcedAnim: AnimationName;
  pausedAnim: boolean;
  manualFrameIndex: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpBufferedTimer: number;
  attackBufferedTimer: number;
}
