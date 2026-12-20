export type AnimationName =
  | 'idle'
  | 'jalan'
  | 'lompat'
  | 'jongkok'
  | 'jongkokJalan'
  | 'serangan'
  | 'seranganEs'
  | 'finalAttack'
  | 'hujanEs';

export type BiomeId =
  | 'sunlit_meadow'
  | 'golden_sunset'
  | 'twilight_mist'
  | 'starlit_night'
  | 'obsidian_storm';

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

export interface GolemBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GolemAnimEvent {
  frame: number;
  type: 'hitbox' | 'cameraShake' | 'spawnProjectile';
  activeFrames?: number[];
  box?: GolemBox;
  durationMs?: number;
  projectile?: 'laser' | 'boulder';
  offset?: { x: number; y: number };
}

export interface GolemAnimDef {
  fps: number;
  loop: boolean;
  frameCount: number;
  frames: number[];
  durationsMs?: number[];
  next?: string;
  holdLastFrame?: boolean;
  events?: GolemAnimEvent[];
}

export type BossAnimName =
  | 'idle'
  | 'walk'
  | 'ground_slam'
  | 'laser_beam'
  | 'boulder_toss'
  | 'hurt'
  | 'defeat';

export interface GolemProjectileConfig {
  frame: number;
  pivot: [number, number];
  speed: number;
  launchVelocityY?: number;
  gravity: number;
  hitbox: GolemBox;
}

export interface GolemFrameDef {
  index: number;
  name: string;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GolemJsonConfig {
  meta: {
    name: string;
    game: string;
    image: string;
    frameWidth: number;
    frameHeight: number;
    columns: number;
    rows: number;
    pivot: [number, number];
    facing: 'right' | 'left';
    suggestedScale: number;
  };
  hurtbox: GolemBox;
  animations: Record<BossAnimName, GolemAnimDef>;
  projectiles: {
    laser: GolemProjectileConfig;
    boulder: GolemProjectileConfig;
  };
  frames: GolemFrameDef[];
}

export interface LoadedGolemAssets {
  config: GolemJsonConfig;
  frames: HTMLCanvasElement[];
}

export type BoltAnimName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'rapid_strike'
  | 'thunder_blink'
  | 'taunt'
  | 'defeat';

export type BoltAttackKey =
  | 'rapid_punch'
  | 'lightning_kick'
  | 'thunder_blink_strike'
  | 'thunderbolt_call';

export interface BoltBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoltSequenceStep {
  frame: number;
  name: string;
  durationMs: number;
}

export interface BoltSequenceEvent {
  frame: number;
  type: 'hitbox' | 'spawnEffect' | 'cameraShake';
  attack?: BoltAttackKey;
  effect?: string;
  offset?: { x: number; y: number };
  activeMs?: number;
  durationMs?: number;
}

export interface BoltSequenceDef {
  loop: boolean;
  next: BoltAnimName | null;
  lockInput: boolean;
  invulnerable: boolean;
  holdLastFrame: boolean;
  sequence: BoltSequenceStep[];
  phases: Record<string, number[]> | null;
  events: BoltSequenceEvent[];
  procedural?: { bobPx: number; periodMs: number };
  placeholder?: boolean;
  fallbackOf?: BoltAnimName;
}

export interface BoltFrameDef {
  index: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  bbox: BoltBox;
}

export interface BoltEffectFrameDef {
  index: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  pivot: { x: number; y: number };
  offset: { x: number; y: number };
}

export interface BoltAttackDef {
  animation: BoltAnimName;
  hitbox: BoltBox;
  damage: number;
  hitCooldownMs: number;
  knockback: { x: number; y: number };
}

export interface BoltAiConfig {
  canDropThrough: boolean;
  dropThroughDurationMs: number;
  decisionCooldownMs: number;
  preferDifferentPlatformThanPlayer: boolean;
  avoidBossHazardZones: boolean;
  followDistancePx: number;
  flankOffsetPx: number;
}

export interface BoltJsonConfig {
  meta: {
    name: string;
    game: string;
    base: string;
    image: string;
    effectsImage: string;
    portraitImage: string;
    facing: 'right' | 'left';
    suggestedScale: number;
    frameIndexByName: Record<string, number>;
    stateFallbacks: Partial<Record<BoltAnimName, BoltAnimName>>;
    flip?: {
      scaleX?: string;
      hitboxX?: string;
      knockbackX?: string;
      effectOffsetX?: string;
      pivot?: string;
    };
  };
  character: {
    image: string;
    frameWidth: number;
    frameHeight: number;
    pivot: [number, number];
    sequences: Record<BoltAnimName, BoltSequenceDef>;
  };
  characterFrames: BoltFrameDef[];
  effects: {
    image: string;
    frames: BoltEffectFrameDef[];
  };
  attacks: Record<BoltAttackKey, BoltAttackDef>;
  aiConfig: BoltAiConfig;
  portrait: { image: string; width: number; height: number };
}

export interface BoltActiveEffect {
  name: string;
  x: number;
  y: number;
  facing: 'right' | 'left';
  age: number;
  duration: number;
  scale: number;
}

export interface LoadedBoltAssets {
  config: BoltJsonConfig;
  characterFrames: HTMLCanvasElement[];
  frameIndexByName: Record<string, number>;
  effectFrames: Record<string, HTMLCanvasElement>;
  effectMetaByName: Record<string, BoltEffectFrameDef>;
  portraitCanvas: HTMLCanvasElement | null;
}

export type BossKind =
  | 'stone_golem'
  | 'crystal_archmage'
  | 'ember_wyvern'
  | 'storm_colossus'
  | 'shadow_reaper'
  | 'bolt'
  | 'final_boss';

export type FinalBossAnimName =
  | 'idle'
  | 'advance'
  | 'teleport'
  | 'scythe'
  | 'special'
  | 'stagger'
  | 'phase2'
  | 'defeat';

export type FinalBossAttackKey =
  | 'scythe_slash'
  | 'scythe_sweep'
  | 'scythe_slam'
  | 'spectral_wave'
  | 'ultimate_channel';

export interface FinalBossSequenceEvent {
  frame: number;
  type: 'hitbox' | 'cameraShake' | 'cameraZoom' | 'spawnEffect' | 'projectile';
  attack?: FinalBossAttackKey;
  activeMs?: number;
  durationMs?: number;
  zoom?: number;
  easeMs?: number;
  effect?: string;
  offset?: { x: number; y: number };
  speed?: number;
  gravity?: number;
}

export interface FinalBossSequenceDef {
  loop: boolean;
  next: FinalBossAnimName | null;
  lockInput: boolean;
  invulnerable: boolean;
  holdLastFrame: boolean;
  sequence: Array<{ frame: number; name: string; durationMs: number }>;
  phases: Record<string, number[]> | null;
  events: FinalBossSequenceEvent[];
}

export interface FinalBossFrameDef {
  index: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  bbox: GolemBox;
}

export interface FinalBossEffectFrameDef {
  index: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  offset: { x: number; y: number };
}

export interface FinalBossAttackDef {
  animation: FinalBossAnimName;
  hitbox: GolemBox;
  damage: number;
  hitCooldownMs: number;
  knockback: { x: number; y: number };
  projectile?: boolean;
}

export interface FinalBossPhaseConfig {
  hpFrom: number;
  hpTo: number;
  idle: FinalBossAnimName;
  transition?: FinalBossAnimName;
  attackPool: FinalBossAttackKey[];
  cooldownMs: [number, number];
  speedMultiplier: number;
  invulnerableDuringTransition?: boolean;
}

export interface FinalBossJsonConfig {
  meta: {
    name: string;
    game: string;
    base: string;
    image: string;
    effectsImage: string;
    portraitImage: string;
    facing: 'right' | 'left';
    suggestedScale: number;
    units?: string;
  };
  character: {
    image: string;
    frameWidth: number;
    frameHeight: number;
    pivot: [number, number];
    sequences: Record<FinalBossAnimName, FinalBossSequenceDef>;
  };
  characterFrames: FinalBossFrameDef[];
  effects: {
    image: string;
    frames: FinalBossEffectFrameDef[];
  };
  attacks: Record<FinalBossAttackKey, FinalBossAttackDef>;
  phasesConfig: {
    fase1: FinalBossPhaseConfig;
    fase2: FinalBossPhaseConfig;
    stagger: { animation: FinalBossAnimName; durationMs: number; interruptsAttack: boolean };
    defeat: { animation: FinalBossAnimName };
  };
  portrait: { image: string; width: number; height: number };
}

export interface LoadedFinalBossAssets {
  config: FinalBossJsonConfig;
  characterFrames: HTMLCanvasElement[];
  effectFrames: Record<string, HTMLCanvasElement>;
  portraitCanvas: HTMLCanvasElement | null;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  totalTimeSeconds: number;
  totalRelics: number;
  rank: 'S' | 'A' | 'B' | 'C';
  completedAt: number;
}

export interface HomeCrystalEntity {
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  age: number;
  collected: boolean;
}

export type BossCastKind =
  | 'arcane_orb'
  | 'sky_rain'
  | 'frost_nova'
  | 'flame_sweep'
  | 'dive_dash'
  | 'meteor_rain'
  | 'lightning_strikes'
  | 'volt_orb'
  | 'surge_slam'
  | 'scythe_slash'
  | 'soul_barrage'
  | 'abyss_rain'
  | 'bolt_pukul'
  | 'bolt_tendang'
  | 'bolt_kedip'
  | 'bolt_combo'
  | 'final_scythe'
  | 'final_special'
  | 'final_teleport'
  | 'final_stagger'
  | 'final_phase2';

export interface MagicLevels {
  fire: number;
  ice: number;
  mana: number;
}

export type MagicUpgradeKind = 'fire' | 'ice' | 'mana';

export interface BossProjectileEntity {
  id: number;
  kind:
    | 'laser'
    | 'boulder'
    | 'arcane_orb'
    | 'sky_shard'
    | 'frost_wave'
    | 'ember_fireball'
    | 'meteor_shard'
    | 'lightning_bolt'
    | 'volt_orb'
    | 'volt_wave'
    | 'scythe_wave'
    | 'soul_orb'
    | 'abyss_shard'
    | 'spectral_wave';
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  dir: 1 | -1;
  age?: number;
  damage?: number;
  knockbackX?: number;
  knockbackY?: number;
}

export interface SkyWarningEntity {
  id: number;
  kind?: 'crystal' | 'meteor' | 'lightning' | 'abyss';
  x: number;
  targetY: number;
  timer: number;
  maxTimer: number;
}

export interface ManaOrbEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  energyAmount: number;
  age: number;
}

export interface ArchmageRenderState {
  x: number;
  y: number;
  facing: 'right' | 'left';
  anim: BossAnimName;
  hp: number;
  maxHp: number;
  hurtFlashTimer: number;
  chilledTimer: number;
  teleportFlash: number;
  castKind: BossCastKind | null;
  defeatTimer?: number;
}

export interface BossHudInfo {
  kind: BossKind;
  hp: number;
  maxHp: number;
  defeated: boolean;
  phase?: 1 | 2;
}

export interface ClearedLevelRecord {
  level: number;
  bestTimeSeconds: number;
  bestRelics: number;
  totalRelics: number;
  score: number;
  clearedAt: number;
}

export interface SavedGameProgress {
  currentLevel: number;
  highestLevel: number;
  score: number;
  lang: 'id' | 'en';
  clearedLevels: ClearedLevelRecord[];
  magicLevels?: MagicLevels;
  boltBefriended?: boolean;
  gameCompleted?: boolean;
  leaderboard?: LeaderboardEntry[];
}

export interface FinalAttackPhaseDef {
  name: string;
  frames: number[];
  durationsMs: number[];
  cameraZoom: number;
}

export interface FinalAttackEvent {
  frame: number;
  type: 'cameraZoom' | 'cameraShake' | 'hitboxOn' | 'hitboxOff';
  zoom?: number;
  easeMs?: number;
  durationMs?: number;
  box?: GolemBox;
  extendToScreenEdge?: boolean;
}

export interface FinalAttackBeamExtension {
  frame: number;
  sx: number;
  width: number;
  offset: { x: number; y: number };
  height: number;
}

export interface FinalAttackFrameDef {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FinalAttackConfig {
  meta: {
    name: string;
    image: string;
    frameWidth: number;
    frameHeight: number;
    columns: number;
    rows: number;
    pivot: [number, number];
    facing: 'right' | 'left';
    suggestedScale: number;
  };
  animation: {
    loop: boolean;
    next: string;
    lockInput: boolean;
    phases: FinalAttackPhaseDef[];
  };
  events: FinalAttackEvent[];
  beamExtension: FinalAttackBeamExtension;
  frames: FinalAttackFrameDef[];
}

export interface LoadedFinalAttackAssets {
  config: FinalAttackConfig;
  frames: HTMLCanvasElement[];
}

export type IceEffectName =
  | 'duri_kecil'
  | 'duri_sedang'
  | 'duri_besar'
  | 'pecahan'
  | 'elemen_duri_kecil'
  | 'elemen_duri_besar'
  | 'elemen_serpihan';

export interface SeranganEsSequenceFrame {
  frame: number;
  name: string;
  durationMs: number;
}

export interface SeranganEsEvent {
  frame: number;
  type: 'cameraShake' | 'spawnEffect';
  durationMs?: number;
  effect?: IceEffectName;
  offset?: { x: number; y: number };
  hitbox?: GolemBox;
}

export interface SeranganEsFrameDef {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SeranganEsConfig {
  meta: {
    name: string;
    facing: 'right' | 'left';
    suggestedScale: number;
    units?: string;
  };
  character: {
    image: string;
    frameWidth: number;
    frameHeight: number;
    pivot: [number, number];
    loop: boolean;
    next: string;
    lockInput: boolean;
    sequence: SeranganEsSequenceFrame[];
    bodyOffsetY?: Record<string, number>;
    events: SeranganEsEvent[];
  };
  effects: {
    image: string;
    frameWidth: number;
    frameHeight: number;
    pivot: [number, number];
    frames: Record<IceEffectName, SeranganEsFrameDef>;
  };
  characterFrames: Record<string, SeranganEsFrameDef>;
}

export interface LoadedIceAttackAssets {
  config: SeranganEsConfig;
  characterFrames: HTMLCanvasElement[];
  effectFrames: Record<IceEffectName, HTMLCanvasElement>;
  usingFallbackEffects: boolean;
}

export interface IceEffectEntity {
  id: number;
  effect: IceEffectName;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  dir: 1 | -1;
  elapsedMs: number;
  durationMs: number;
  hitbox: GolemBox | null;
  hitHazardIds: string[];
  bossHitApplied: boolean;
}

export type HujanEsEffectName =
  | 'es_tunggal'
  | 'kelompok_kecil'
  | 'hujan_lebat'
  | 'benturan_tanah'
  | 'duri_beku';

export interface HujanEsEvent {
  frame: number;
  type: 'cameraZoom' | 'cameraShake' | 'startRain';
  zoom?: number;
  easeMs?: number;
  durationMs?: number;
  rain?: string;
}

export interface HujanEsStageDef {
  fromMs: number;
  effect: 'es_tunggal' | 'kelompok_kecil' | 'hujan_lebat';
  perSecond: number;
}

export interface HujanEsRainDef {
  durationMs: number;
  spawnArea: {
    xFromPlayer: [number, number];
    yAboveScreenPx: number;
  };
  fallSpeed: number;
  angleDeg: number;
  stages: HujanEsStageDef[];
  onGroundHit: {
    effect: 'benturan_tanah';
    durationMs: number;
    leaves: {
      effect: 'duri_beku';
      chance: number;
      durationMs: number;
    };
  };
  hitboxes: Record<HujanEsEffectName, GolemBox>;
}

export interface HujanEsEffectFrameDef {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  name: HujanEsEffectName;
  size?: [number, number];
}

export interface HujanEsConfig {
  meta: {
    name: string;
    facing: 'right' | 'left';
    suggestedScale: number;
    units?: string;
  };
  character: {
    image: string;
    frameWidth: number;
    frameHeight: number;
    pivot: [number, number];
    loop: boolean;
    next: string;
    lockInput: boolean;
    invulnerable: boolean;
    sequence: SeranganEsSequenceFrame[];
    phases?: Record<string, number[]>;
    events: HujanEsEvent[];
  };
  rain: {
    hujan_es: HujanEsRainDef;
  };
  effects: {
    image: string;
    frameWidth: number;
    frameHeight: number;
    pivot: [number, number];
    pivotNote?: string;
    frames: HujanEsEffectFrameDef[];
  };
  characterFrames: SeranganEsFrameDef[];
}

export interface LoadedHujanEsAssets {
  config: HujanEsConfig;
  characterFrames: HTMLCanvasElement[];
  effectFrames: Record<HujanEsEffectName, HTMLCanvasElement>;
  usingFallbackEffects: boolean;
}

export interface IceRainProjectileEntity {
  id: number;
  effect: 'es_tunggal' | 'kelompok_kecil' | 'hujan_lebat';
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  hitBoss: boolean;
  hitHazardIds: string[];
}

export interface IceRainGroundEntity {
  id: number;
  effect: 'benturan_tanah' | 'duri_beku';
  x: number;
  y: number;
  dir: 1 | -1;
  elapsedMs: number;
  durationMs: number;
  hitBoss: boolean;
  hitHazardIds: string[];
}

export interface LoadedSpriteAssets {
  config: SpriteConfig;
  frames: Record<'idle' | 'jalan' | 'lompat' | 'jongkok', HTMLCanvasElement[]>;
  cleanedBackground: boolean;
  attack: LoadedAttackAssets;
  crouchWalk: LoadedCrouchWalkAssets;
  golem: LoadedGolemAssets;
  finalAttack: LoadedFinalAttackAssets;
  iceAttack: LoadedIceAttackAssets;
  iceRain: LoadedHujanEsAssets;
  bolt: LoadedBoltAssets | null;
  finalBoss: LoadedFinalBossAssets | null;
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

export type HazardKind =
  | 'wisp'
  | 'sentinel'
  | 'ember_imp'
  | 'iron_guardian'
  | 'frost_knight';

export type EnemyProjectileKind = 'ember_bolt' | 'iron_orb' | 'frost_shard';

export interface EnemyProjectileEntity {
  id: number;
  kind: EnemyProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  radius: number;
  damage: number;
  dir: 1 | -1;
  age: number;
}

export interface Hazard {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  vx: number;
  radius: number;
  kind: HazardKind;
  phase: number;
  hp: number;
  maxHp: number;
  hurtFlashTimer?: number;
  chilledTimer?: number;
  attackCooldown?: number;
  attackWindup?: number;
  attackAimDir?: 1 | -1;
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
  highestLevel: number;
  score: number;
  energy: number;
  maxEnergy: number;
  relics: number;
  totalRelics: number;
  progressPct: number;
  elapsedSeconds: number;
  checkpointIndex: number;
  defeatedHazards: number;
  boss: BossHudInfo | null;
  iceAttackAvailable: boolean;
  iceAttackActive: boolean;
  iceAttackCooldown: number;
  iceAttackMaxCooldown: number;
  iceUnlocked?: boolean;
  shieldAvailable: boolean;
  shieldActive: boolean;
  shieldRemaining: number;
  shieldCooldown: number;
  shieldMaxCooldown: number;
  shieldUnlocked?: boolean;
  finalAttackVisible: boolean;
  finalAttackAvailable: boolean;
  finalAttackActive: boolean;
  iceRainVisible: boolean;
  iceRainAvailable: boolean;
  iceRainActive: boolean;
  attackLocked: boolean;
  magicLevels: MagicLevels;
  isBonusLevel: boolean;
  isTrainingArena?: boolean;
  pendingMagicUpgrade: boolean;
  lastUpgradedMagic: MagicUpgradeKind | null;
  boltAssistUnlocked?: boolean;
  boltAssistAvailable?: boolean;
  boltAssistActive?: boolean;
  boltAssistRemaining?: number;
  boltAssistCooldown?: number;
  boltAssistMaxCooldown?: number;
  boltCompanionMode?: boolean;
  boltDefeatedHold?: boolean;
  sealsCollected?: number;
  totalSeals?: number;
  isFinalLevel?: boolean;
  homeCrystalDropped?: boolean;
  homeCrystalCollected?: boolean;
  finalBossEndingHold?: boolean;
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
