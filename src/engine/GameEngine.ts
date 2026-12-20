import { gameAudio } from './audio';
import {
  generateLevel,
  generateTrainingArena,
  GROUND_Y,
  TRAINING_BOSS_ROTATION,
  type LevelBlueprint,
} from './levelData';
import { FINAL_BOSS_LEVEL } from './progressStorage';
import {
  createWorldArtBank,
  drawArchmageProjectile,
  drawCollectible,
  drawCrystalArchmageBoss,
  drawEmberWyvernBoss,
  drawEnemyProjectile,
  drawFlowers,
  drawForegroundFraming,
  drawHazard,
  drawManaOrb,
  drawPlatform,
  drawShadowReaperBoss,
  drawSkyAndParallax,
  drawSkyWarning,
  drawStormColossusBoss,
  drawWorldProp,
  type WorldArtBank,
} from './pixelWorldArt';
import type {
  AnimationName,
  BiomeId,
  BoltActiveEffect,
  BoltAnimName,
  BoltAttackKey,
  BoltBox,
  BossAnimName,
  BossCastKind,
  BossKind,
  BossProjectileEntity,
  ClearedLevelRecord,
  DebugOptions,
  DebugSnapshot,
  EnemyProjectileEntity,
  ExplosionEntity,
  FinalBossAnimName,
  FinalBossAttackKey,
  FireballEntity,
  GameState,
  GolemBox,
  Hazard,
  HomeCrystalEntity,
  HudSnapshot,
  HujanEsEffectName,
  IceEffectEntity,
  IceRainGroundEntity,
  IceRainProjectileEntity,
  InputState,
  LoadedSpriteAssets,
  MagicLevels,
  MagicUpgradeKind,
  ManaOrbEntity,
  Particle,
  Platform,
  SkyWarningEntity,
} from '../types/game';

const LOGICAL_HEIGHT = 540;
const GRAVITY = 1580;
const MAX_FALL_SPEED = 860;
const JUMP_VELOCITY = -660;
const MOVE_ACCEL = 1850;
const AIR_ACCEL = 1300;
const MAX_RUN_SPEED = 265;
const CROUCH_RUN_SPEED = 105;
const GROUND_FRICTION = 2100;

const PLAYER_SCALE = 0.65;
const STAND_W = 42;
const STAND_H = 118;
const CROUCH_W = 44;
const CROUCH_H = 90;

export const GOLEM_SCALE = 2.1;
export const BOLT_SCALE = 0.84;
const ICE_ATTACK_COOLDOWN_SEC = 5.0;
const BOLT_ASSIST_DURATION_SEC = 5.0;
const BOLT_ASSIST_COOLDOWN_SEC = 14.0;

interface BossState {
  kind: BossKind;
  x: number;
  y: number;
  vx: number;
  facing: 'right' | 'left';
  hp: number;
  maxHp: number;
  anim: BossAnimName;
  framePos: number;
  frameElapsedMs: number;
  stateTimer: number;
  idleDuration: number;
  walkDuration: number;
  attackCooldown: number;
  staggerCooldown: number;
  hurtFlashTimer: number;
  chilledTimer: number;
  teleportFlash: number;
  castKind: BossCastKind | null;
  archTargetX: number;
  archTargetY: number;
  slamHitApplied: boolean;
  slamShakeFired: boolean;
  projectileFired: boolean;
  defeatHoldTimer: number;
  defeatFinished: boolean;
  boltAnim?: BoltAnimName;
  boltFramePos?: number;
  boltFrameElapsedMs?: number;
  boltVy?: number;
  boltGrounded?: boolean;
  boltDashTargetX?: number;
  boltBlinkCooldown?: number;
  boltJumpCooldown?: number;
  boltDefeatDialogueSent?: boolean;
  boltEventsFired?: Set<string>;
  boltHitCooldowns?: Partial<Record<BoltAttackKey, number>>;
  // Final Boss (Penyihir Hitam Raksasa) state
  finalAnim?: FinalBossAnimName;
  finalSeqIndex?: number;
  finalSeqElapsedMs?: number;
  finalPhase?: 1 | 2;
  finalPhase2Done?: boolean;
  finalEventsFired?: Set<string>;
  finalDecisionCooldown?: number;
  finalLastAttack?: FinalBossAttackKey | null;
  finalHitCooldowns?: Record<string, number>;
  finalWalkTargetX?: number;
  finalActiveEffects?: Array<{
    name: string;
    x: number;
    y: number;
    facing: 'right' | 'left';
    timer: number;
    maxTimer: number;
  }>;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onDebugUpdate: (debug: DebugSnapshot) => void;
  onStateChange: (state: GameState) => void;
  onLevelCleared?: (record: ClearedLevelRecord) => void;
  onMagicUpgrade?: (magicLevels: MagicLevels) => void;
  onBoltDefeated?: () => void;
  onFinalBossPhase2?: () => void;
  onHomeCrystalCollected?: () => void;
}

export interface EngineInitOptions {
  initialLevel?: number;
  initialHighestLevel?: number;
  initialScore?: number;
  initialState?: GameState;
  initialMagicLevels?: MagicLevels;
  initialBoltBefriended?: boolean;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprites: LoadedSpriteAssets;
  private artCache = new Map<BiomeId, WorldArtBank>();
  private art: WorldArtBank;
  private level: LevelBlueprint;
  private callbacks: EngineCallbacks;

  private viewW = 960;
  private viewH = LOGICAL_HEIGHT;
  private worldOffsetY = 0;

  private gameState: GameState = 'TITLE_MENU';
  private trainingMode = false;
  private dialoguePaused = false;
  private preTrainingLevel = 1;
  private preTrainingScore = 0;
  private loopCount = 1;
  private highestLevel = 1;
  private score = 0;
  private levelStartScore = 0;
  private levelSeed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  private seedNonce = 1;
  private recentLevelSignatures: string[] = [];
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private simTime = 0;
  private elapsedRunTime = 0;
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeDuration = 0.24;
  private shakeMagnitude = 0;

  // Player state (x, y is the exact pivot [72, 188] foot contact position)
  private px = 280;
  private py = 448;
  private vx = 0;
  private vy = 0;
  private facing: 'right' | 'left' = 'right';
  private grounded = false;
  private crouching = false;
  private coyoteTimer = 0;
  private airJumpsRemaining = 1;
  private invulnTimer = 0;
  private energy = 100;
  private maxEnergy = 100;
  private magicLevels: MagicLevels = { fire: 1, ice: 1, mana: 1 };
  private pendingMagicUpgrade = false;
  private lastUpgradedMagic: MagicUpgradeKind | null = null;
  private spawnX = 280;
  private spawnY = 448;
  private checkpointIndex = 0;

  // Animation state
  private currentAnim: AnimationName = 'idle';
  private animTimer = 0;
  private frameIndex = 0;
  private lastStepFrame = -1;

  // Attack & Fireball state (serangan.json)
  private attacking = false;
  private attackShotFired = false;
  private attackFrameElapsedMs = 0;
  private fireballs: FireballEntity[] = [];
  private explosions: ExplosionEntity[] = [];
  private nextProjectileId = 1;
  private defeatedHazards = 0;

  // Final Attack state (final_attack.json) - Fire Final Attack
  private finalAttackActive = false;
  private finalAttackUsed = false;
  private finalAttackFrame = 0;
  private finalAttackElapsedMs = 0;
  private finalAttackHitboxActive = false;
  private finalAttackHitCooldown = 0;
  private finalAttackHitBox: GolemBox | null = null;
  private finalAttackExtendToEdge = false;
  private finalAttackDurationsMs: number[] = [];

  // Hujan Es Final Attack state (hujan_es.json) - Ice Rain Final Attack
  private iceRainActive = false;
  private iceRainUsed = false;
  private iceRainFrame = 0;
  private iceRainElapsedMs = 0;
  private iceRainDurationsMs: number[] = [];
  private rainActive = false;
  private rainElapsedMs = 0;
  private rainFacingDir: 1 | -1 = 1;
  private rainSpawnAcc: Record<'es_tunggal' | 'kelompok_kecil' | 'hujan_lebat', number> = {
    es_tunggal: 0,
    kelompok_kecil: 0,
    hujan_lebat: 0,
  };
  private iceRainProjectiles: IceRainProjectileEntity[] = [];
  private iceRainGroundEffects: IceRainGroundEntity[] = [];

  // Ice Attack state (serangan_es.json) - Tactical Ice Spikes
  private iceAttackActive = false;
  private iceAttackFrame = 0;
  private iceAttackElapsedMs = 0;
  private iceAttackCooldown = 0;
  private iceEffects: IceEffectEntity[] = [];
  private iceBossHitCooldown = 0;
  private iceAttackDurationsMs: number[] = [];

  // Protective Shield state
  private shieldTimer = 0;
  private shieldCooldown = 0;
  private shieldFlashTimer = 0;

  // Bolt Rival-Turned-Ally Assist state
  private boltBefriended = false;
  private boltAssistActive = false;
  private boltAssistCooldown = 0;
  private boltAssistTimer = 0;
  private boltAssistX = 0;
  private boltAssistY = 0;
  private boltAssistDir: 1 | -1 = 1;
  private boltAssistVy = 0;
  private boltAssistGrounded = true;
  private boltAssistDropThroughTimer = 0;
  private boltAssistMoving = false;
  private boltAssistAnim: BoltAnimName = 'run';
  private boltAssistFramePos = 0;
  private boltAssistFrameElapsedMs = 0;
  private boltAssistEventsFired = new Set<string>();
  private boltAssistState: 'chase' | 'attack' | 'follow' = 'chase';
  private boltAssistPhaseTimer = 0;
  private boltAssistAttackIndex = 0;
  private boltAssistAttackHitDone = false;
  private boltAssistSecondHitDone = false;
  private boltAssistDecisionTimer = 0;
  private boltAssistJumpCooldown = 0;
  private boltAssistGoalX = 0;
  private boltAssistGoalY = GROUND_Y;
  private boltAssistPlayerAnchorX = 0;
  private boltAssistPlayerAnchorY = GROUND_Y;
  private boltAssistFlankSide: 1 | -1 = -1;
  private boltAssistIdleScanTimer = 1.6;
  private boltAssistStuckTimer = 0;
  private boltAssistLastX = 0;
  private boltDefeatedHold = false;
  // Level 26 Autonomous Bolt Companion AI state
  private boltCompActive = false;
  private boltCompX = 180;
  private boltCompY = GROUND_Y;
  private boltCompVy = 0;
  private boltCompDir: 1 | -1 = 1;
  private boltCompGrounded = true;
  private boltCompAnim: BoltAnimName = 'idle';
  private boltCompFramePos = 0;
  private boltCompFrameElapsedMs = 0;
  private boltCompEventsFired = new Set<string>();
  private boltCompTargetPlatIdx = -1; // -1 = ground, 0..2 = floating platforms
  private boltCompDecisionTimer = 0.25;
  private boltCompDropThroughTimer = 0;
  private boltCompStuckTimer = 0;
  private boltCompLastX = 180;
  private boltCompAttackCd = 0.35;
  private boltCompAttackTimer = 0;
  private boltCompAttackHitDone = false;
  private boltCompSecondHitDone = false;
  private boltCompAttackKind: 'rapid_strike' | 'thunder_blink' = 'rapid_strike';
  private boltCompBlinkCd = 0;
  private boltCompBossHitCooldown = 0;
  private boltCompDashFxTimer = 0;
  private boltActiveEffects: BoltActiveEffect[] = [];
  // Final Boss Kristal Pulang ending state
  private homeCrystal: HomeCrystalEntity | null = null;
  private finalBossEndingHold = false;
  private lightningBolts: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    timer: number;
    maxTimer: number;
    seed: number;
  }> = [];

  // Boss (Stone Golem / Crystal Archmage / Final Boss) & Drops
  private boss: BossState | null = null;
  private bossProjectiles: BossProjectileEntity[] = [];
  private skyWarnings: SkyWarningEntity[] = [];
  private manaOrbs: ManaOrbEntity[] = [];
  private enemyProjectiles: EnemyProjectileEntity[] = [];

  // Camera & Cinematic Zoom
  private camX = 0;
  private camZoom = 1;
  private camZoomFrom = 1;
  private camZoomTarget = 1;
  private camZoomElapsed = 0;
  private camZoomDuration = 0;

  // Particles
  private particles: Particle[] = [];

  // Input
  private input: InputState = {
    left: false,
    right: false,
    down: false,
    jumpHeld: false,
    jumpBufferedTimer: 0,
    attackBufferedTimer: 0,
  };

  // Debug options
  private debugOpts: DebugOptions = {
    showPivot: false,
    showHitbox: false,
    manualMode: false,
    forcedAnim: 'idle',
    pausedAnim: false,
    manualFrameIndex: 0,
  };

  private hudSyncAccumulator = 0;

  constructor(
    canvas: HTMLCanvasElement,
    sprites: LoadedSpriteAssets,
    callbacks: EngineCallbacks,
    initOptions?: EngineInitOptions,
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;

    this.sprites = sprites;

    const startLevel = Math.max(1, Math.floor(initOptions?.initialLevel ?? 1));
    const startHighest = Math.max(startLevel, Math.floor(initOptions?.initialHighestLevel ?? startLevel));
    const startScore = Math.max(0, Math.floor(initOptions?.initialScore ?? 0));
    const startState: GameState = initOptions?.initialState ?? 'TITLE_MENU';

    const initM = initOptions?.initialMagicLevels;
    this.magicLevels = {
      fire: Math.max(1, Math.floor(initM?.fire ?? 1)),
      ice: Math.max(1, Math.floor(initM?.ice ?? 1)),
      mana: Math.max(1, Math.floor(initM?.mana ?? 1)),
    };
    this.boltBefriended = initOptions?.initialBoltBefriended === true;
    this.maxEnergy = this.getMaxEnergy();

    this.loopCount = startLevel;
    this.highestLevel = startHighest;
    this.score = startScore;
    this.levelStartScore = startScore;
    this.levelSeed = this.nextRandomLevelSeed();
    this.level = generateLevel(this.loopCount, this.levelSeed, this.recentLevelSignatures);
    this.art = this.getArtBank(this.level.biome);
    this.callbacks = callbacks;
    this.finalAttackDurationsMs = this.buildFinalAttackDurations();
    this.iceAttackDurationsMs = this.buildIceAttackDurations();
    this.iceRainDurationsMs = this.buildIceRainDurations();

    this.resizeToContainer();
    this.resetWorldState(startState);
  }

  private getMaxEnergy(): number {
    return 100 + (this.magicLevels.mana - 1) * 20;
  }

  private getFireballDamage(): number {
    return 15 + (this.magicLevels.fire - 1) * 5;
  }

  private getFireballSpeedMult(): number {
    return 1 + Math.min(0.45, (this.magicLevels.fire - 1) * 0.08);
  }

  private getIceBonusDamage(): number {
    return (this.magicLevels.ice - 1) * 4;
  }

  private getIceCooldownSec(): number {
    if (this.trainingMode) return 0.8;
    return Math.max(2.4, ICE_ATTACK_COOLDOWN_SEC - (this.magicLevels.ice - 1) * 0.45);
  }

  private getManaGainMultiplier(): number {
    return 1 + (this.magicLevels.mana - 1) * 0.2;
  }

  public upgradeMagic(kind: MagicUpgradeKind): boolean {
    if (!this.pendingMagicUpgrade) return false;
    this.magicLevels = {
      ...this.magicLevels,
      [kind]: this.magicLevels[kind] + 1,
    };
    this.maxEnergy = this.getMaxEnergy();
    if (kind === 'mana') {
      this.energy = this.maxEnergy;
    }
    this.pendingMagicUpgrade = false;
    this.lastUpgradedMagic = kind;
    gameAudio.playUpgrade();
    this.callbacks.onMagicUpgrade?.({ ...this.magicLevels });
    this.emitHudSnapshot();
    return true;
  }

  private nextRandomLevelSeed(): number {
    this.seedNonce = (this.seedNonce + 1) >>> 0;
    let cryptoRand = 0;
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      cryptoRand = arr[0] ?? 0;
    } else {
      cryptoRand = Math.floor(Math.random() * 0xffffffff);
    }
    const perfPart = typeof performance !== 'undefined' ? Math.floor(performance.now() * 1000) : 0;
    return (
      (Date.now() ^
        perfPart ^
        cryptoRand ^
        Math.imul(this.loopCount, 2654435761) ^
        Math.imul(this.seedNonce, 0x9e3779b9)) >>>
      0
    );
  }

  private recordLevelSignature(sig?: string) {
    if (!sig) return;
    this.recentLevelSignatures.push(sig);
    if (this.recentLevelSignatures.length > 8) {
      this.recentLevelSignatures.shift();
    }
  }

  private getArtBank(biome: BiomeId): WorldArtBank {
    let cached = this.artCache.get(biome);
    if (!cached) {
      cached = createWorldArtBank(biome);
      this.artCache.set(biome, cached);
    }
    return cached;
  }

  public start() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    gameAudio.setBgmMode('silent');
  }

  public resizeToContainer() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const cssW = rect && rect.width > 0 ? rect.width : window.innerWidth;
    const cssH = rect && rect.height > 0 ? rect.height : window.innerHeight;
    const aspect = cssW / Math.max(1, cssH);

    if (aspect >= 1) {
      // Landscape / Desktop: fixed 540px logical height with exact aspect width
      this.viewH = LOGICAL_HEIGHT;
      this.viewW = Math.max(540, Math.round(LOGICAL_HEIGHT * aspect));
      this.worldOffsetY = 0;
    } else {
      // Portrait Mobile: keep comfortable horizontal span (432px) and exact aspect height
      // so pixels remain strictly 1:1 square with zero horizontal squishing.
      this.viewW = 432;
      this.viewH = Math.max(LOGICAL_HEIGHT, Math.round(this.viewW / Math.max(0.35, aspect)));
      this.worldOffsetY = Math.round((this.viewH - LOGICAL_HEIGHT) * 0.78);
    }

    if (this.canvas.width !== this.viewW || this.canvas.height !== this.viewH) {
      this.canvas.width = this.viewW;
      this.canvas.height = this.viewH;
    }
    this.ctx.imageSmoothingEnabled = false;
  }

  public getState(): GameState {
    return this.gameState;
  }

  public setState(next: GameState) {
    if (next === 'PLAYING' && (this.gameState === 'TITLE_MENU' || this.gameState === 'GAME_OVER' || this.gameState === 'LEVEL_COMPLETE')) {
      this.restartCurrentLevel();
      return;
    }
    this.gameState = next;
    this.syncBgmMode();
    this.callbacks.onStateChange(next);
  }

  public restartGame() {
    this.restartCurrentLevel();
  }

  public startTrainingArena() {
    if (!this.trainingMode) {
      this.preTrainingLevel = this.loopCount;
      this.preTrainingScore = this.score;
    }
    this.trainingMode = true;
    this.pendingMagicUpgrade = false;
    this.lastUpgradedMagic = null;
    this.resetWorldState('PLAYING');
  }

  public exitTrainingArena() {
    if (!this.trainingMode) return;
    this.trainingMode = false;
    this.loopCount = this.preTrainingLevel;
    this.score = this.preTrainingScore;
    this.levelStartScore = this.preTrainingScore;
    this.levelSeed = this.nextRandomLevelSeed();
    this.resetWorldState('TITLE_MENU');
  }

  public resetTrainingTarget() {
    if (!this.trainingMode) return;
    this.energy = this.maxEnergy;
    this.iceAttackCooldown = 0;
    this.shieldCooldown = 0;
    this.boltAssistCooldown = 0;
    this.finalAttackUsed = false;
    this.iceRainUsed = false;
    this.iceRainProjectiles = [];
    this.iceRainGroundEffects = [];
    this.iceEffects = [];
    this.fireballs = [];
    if (this.boss) {
      this.boss.hp = this.boss.maxHp;
      this.boss.hurtFlashTimer = 0;
      this.boss.chilledTimer = 0;
      this.boss.defeatHoldTimer = 0;
      this.boss.defeatFinished = false;
      this.boss.boltAnim = 'idle';
      this.boss.boltFramePos = 0;
      this.boss.boltFrameElapsedMs = 0;
      this.boss.boltDefeatDialogueSent = false;
      this.setBossAnim(this.boss, 'idle');
      this.spawnDustBurst(this.boss.x, this.boss.y - 60, 20, '#7dd3fc');
    }
    this.spawnDustBurst(this.px, this.py - 56, 14, '#5eead4');
    this.emitHudSnapshot();
  }

  public cycleTrainingBoss() {
    if (!this.trainingMode || !this.boss) return;
    const idx = TRAINING_BOSS_ROTATION.indexOf(this.boss.kind);
    const nextKind = TRAINING_BOSS_ROTATION[(idx + 1) % TRAINING_BOSS_ROTATION.length];
    const baseGroundY = this.level.bossSpawnY ?? GROUND_Y;
    const spawnY =
      nextKind === 'stone_golem' || nextKind === 'bolt'
        ? baseGroundY
        : nextKind === 'final_boss'
          ? baseGroundY - 72
          : baseGroundY - 96;
    const spawnX = this.level.bossSpawnX ?? 485;
    const trainingHp = nextKind === 'final_boss' ? 1250 : 800;

    this.boss.kind = nextKind;
    this.boss.x = spawnX;
    this.boss.y = spawnY;
    this.boss.archTargetX = spawnX;
    this.boss.archTargetY = spawnY;
    this.boss.vx = 0;
    this.boss.hp = trainingHp;
    this.boss.maxHp = trainingHp;
    this.boss.hurtFlashTimer = 0;
    this.boss.chilledTimer = 0;
    this.boss.teleportFlash = 0.25;
    this.boss.defeatHoldTimer = 0;
    this.boss.defeatFinished = false;
    this.boss.boltAnim = 'idle';
    this.boss.boltFramePos = 0;
    this.boss.boltFrameElapsedMs = 0;
    this.boss.boltVy = 0;
    this.boss.boltGrounded = true;
    this.boss.boltDefeatDialogueSent = false;
    this.boss.finalAnim = 'idle';
    this.boss.finalSeqIndex = 0;
    this.boss.finalSeqElapsedMs = 0;
    this.boss.finalPhase = 1;
    this.boss.finalPhase2Done = false;
    this.boss.finalEventsFired = new Set();
    this.boss.finalDecisionCooldown = 0.9;
    this.boss.finalLastAttack = null;
    this.boss.finalHitCooldowns = {};
    this.boss.finalActiveEffects = [];
    this.boss.finalWalkTargetX = spawnX;
    this.homeCrystal = null;
    this.finalBossEndingHold = false;
    this.bossProjectiles = [];
    this.skyWarnings = [];
    this.setBossAnim(this.boss, 'idle');
    this.spawnDustBurst(
      spawnX,
      spawnY - 56,
      24,
      nextKind === 'bolt' ? '#facc15' : nextKind === 'final_boss' ? '#c084fc' : '#e0f2fe',
    );
    gameAudio.playArchmageCast('blink');
    this.emitHudSnapshot();
  }

  public restartCurrentLevel() {
    this.score = this.levelStartScore;
    if (!this.trainingMode) {
      this.levelSeed = this.nextRandomLevelSeed();
    }
    this.resetWorldState('PLAYING');
  }

  public restartFromLevelOne() {
    this.trainingMode = false;
    this.resetProgress('PLAYING');
  }

  public resetProgress(targetState: GameState = 'PLAYING') {
    this.trainingMode = false;
    this.loopCount = 1;
    this.highestLevel = 1;
    this.score = 0;
    this.levelStartScore = 0;
    this.magicLevels = { fire: 1, ice: 1, mana: 1 };
    this.boltBefriended = false;
    this.maxEnergy = this.getMaxEnergy();
    this.pendingMagicUpgrade = false;
    this.lastUpgradedMagic = null;
    this.callbacks.onMagicUpgrade?.({ ...this.magicLevels });
    this.levelSeed = this.nextRandomLevelSeed();
    this.resetWorldState(targetState);
  }

  public nextLevel() {
    this.trainingMode = false;
    this.pendingMagicUpgrade = false;
    this.lastUpgradedMagic = null;
    this.loopCount += 1;
    this.highestLevel = Math.max(this.highestLevel, this.loopCount);
    this.levelStartScore = this.score;
    this.levelSeed = this.nextRandomLevelSeed();
    this.resetWorldState('PLAYING');
  }

  public startAtLevel(targetLevel: number) {
    this.trainingMode = false;
    this.pendingMagicUpgrade = false;
    this.lastUpgradedMagic = null;
    this.loopCount = Math.max(1, Math.floor(targetLevel));
    this.highestLevel = Math.max(this.highestLevel, this.loopCount);
    this.levelStartScore = this.score;
    this.levelSeed = this.nextRandomLevelSeed();
    this.resetWorldState('PLAYING');
  }

  public unlockAllLevels() {
    this.highestLevel = Math.max(this.highestLevel, FINAL_BOSS_LEVEL);
    this.boltBefriended = true;
    this.emitHudSnapshot();
    this.emitDebugSnapshot();
    if (this.gameState === 'PLAYING') {
      this.spawnDustBurst(this.px, this.py - 46, 22, '#ffd866');
      this.spawnDustBurst(this.px, this.py - 46, 12, '#7dd3fc');
    }
  }

  public triggerFinishOverlay() {
    if (this.gameState === 'LEVEL_COMPLETE') return;
    this.gameState = 'LEVEL_COMPLETE';
    this.syncBgmMode();
    this.score += 250 * this.loopCount;
    this.highestLevel = Math.max(this.highestLevel, this.loopCount + 1);
    if (this.level.isBonusLevel) {
      this.pendingMagicUpgrade = true;
      this.lastUpgradedMagic = null;
    } else {
      this.pendingMagicUpgrade = false;
      this.lastUpgradedMagic = null;
    }
    gameAudio.playVictory();
    this.emitHudSnapshot();
    this.emitDebugSnapshot();
    const collected = this.level.collectibles.filter((c) => c.collected).length;
    this.callbacks.onLevelCleared?.({
      level: this.loopCount,
      bestTimeSeconds: Math.floor(this.elapsedRunTime),
      bestRelics: collected,
      totalRelics: this.level.collectibles.length,
      score: this.score,
      clearedAt: Date.now(),
    });
    this.callbacks.onStateChange('LEVEL_COMPLETE');
  }

  public setInputKey(action: 'left' | 'right' | 'down' | 'jump' | 'attack', pressed: boolean) {
    if (action === 'jump') {
      if (pressed && !this.input.jumpHeld && !this.isActionInputLocked()) {
        this.input.jumpBufferedTimer = 0.13;
      }
      this.input.jumpHeld = pressed;
      return;
    }
    if (action === 'attack') {
      if (pressed && !this.isActionInputLocked()) {
        this.input.attackBufferedTimer = 0.15;
      }
      return;
    }
    this.input[action] = pressed;
  }

  public clearInputs() {
    this.input.left = false;
    this.input.right = false;
    this.input.down = false;
    this.input.jumpHeld = false;
    this.input.jumpBufferedTimer = 0;
    this.input.attackBufferedTimer = 0;
  }

  public updateDebugOptions(partial: Partial<DebugOptions>) {
    const prevAnim = this.debugOpts.forcedAnim;
    const prevManual = this.debugOpts.manualMode;
    this.debugOpts = { ...this.debugOpts, ...partial };
    if (
      this.debugOpts.manualMode &&
      (!prevManual || prevAnim !== this.debugOpts.forcedAnim)
    ) {
      this.currentAnim = this.debugOpts.forcedAnim;
      this.animTimer = 0;
      this.frameIndex = 0;
      this.attackFrameElapsedMs = 0;
      this.attackShotFired = false;
    }
    this.emitDebugSnapshot();
  }

  public triggerTestAnimation(anim: AnimationName) {
    this.debugOpts.manualMode = true;
    this.debugOpts.forcedAnim = anim;
    this.debugOpts.pausedAnim = false;
    this.currentAnim = anim;
    this.animTimer = 0;
    this.frameIndex = 0;
    this.attackFrameElapsedMs = 0;
    this.attackShotFired = false;
    this.finalAttackFrame = 0;
    this.finalAttackElapsedMs = 0;
    this.iceRainFrame = 0;
    this.iceRainElapsedMs = 0;
    this.iceAttackFrame = 0;
    this.iceAttackElapsedMs = 0;
    if (anim === 'serangan') {
      this.attacking = true;
    } else {
      this.attacking = false;
    }
    this.emitDebugSnapshot();
  }

  public spawnTestFireball() {
    this.spawnFireballFromPlayer();
    this.emitDebugSnapshot();
  }

  private isActionInputLocked(): boolean {
    return (
      (this.finalAttackActive && this.sprites.finalAttack.config.animation.lockInput) ||
      (this.iceRainActive && this.sprites.iceRain.config.character.lockInput) ||
      (this.iceAttackActive && this.sprites.iceAttack.config.character.lockInput)
    );
  }

  public setDialoguePaused(paused: boolean) {
    this.dialoguePaused = paused;
    if (paused) {
      this.clearInputs();
    }
  }

  public isIceUnlocked(): boolean {
    return this.trainingMode || this.highestLevel >= 3;
  }

  public isShieldUnlocked(): boolean {
    return this.trainingMode || this.highestLevel >= 2;
  }

  public isFinalBossCompanionMode(): boolean {
    return Boolean(
      this.sprites.bolt &&
        !this.trainingMode &&
        this.level.bossKind === 'final_boss',
    );
  }

  public isBoltAssistUnlocked(): boolean {
    if (!this.sprites.bolt) return false;
    if (this.level.bossKind === 'bolt' && !this.trainingMode) return false;
    if (this.isFinalBossCompanionMode()) return true;
    return this.trainingMode || this.boltBefriended;
  }

  private getBoltAssistCooldownSec(): number {
    if (this.trainingMode) return 2.5;
    return BOLT_ASSIST_COOLDOWN_SEC;
  }

  public canTriggerBoltAssist(): boolean {
    if (this.isFinalBossCompanionMode()) return false;
    return (
      this.gameState === 'PLAYING' &&
      !this.dialoguePaused &&
      this.isBoltAssistUnlocked() &&
      !this.boltAssistActive &&
      this.boltAssistCooldown <= 0
    );
  }

  public triggerBoltAssist(): boolean {
    if (!this.canTriggerBoltAssist()) return false;
    this.boltAssistActive = true;
    this.boltAssistTimer = 0;
    this.boltAssistState = 'chase';
    this.boltAssistPhaseTimer = 0;
    this.boltAssistAttackIndex = 0;
    this.boltAssistAttackHitDone = false;
    this.boltAssistSecondHitDone = false;
    this.boltAssistCooldown = this.getBoltAssistCooldownSec();

    const dir: 1 | -1 =
      this.boss && this.boss.anim !== 'defeat'
        ? this.boss.x >= this.px
          ? 1
          : -1
        : this.facing === 'right'
          ? 1
          : -1;
    const anchorPlatY = this.findBoltLandingSurfaceBelow(this.px, this.py - 12);
    const flankSide: 1 | -1 = dir === 1 ? -1 : 1;
    const spawnX = Math.max(40, Math.min(this.level.worldWidth - 40, this.px + flankSide * 78));
    const spawnSurfaceY = this.findBoltLandingSurfaceBelow(spawnX, this.py - 16);
    const spawnOnSolid = spawnSurfaceY !== null && spawnSurfaceY - this.py <= 140;

    this.boltAssistDir = dir;
    this.boltAssistX = spawnX;
    this.boltAssistY = spawnOnSolid ? spawnSurfaceY! : this.py;
    this.boltAssistVy = 0;
    this.boltAssistGrounded = spawnOnSolid || this.grounded;
    this.boltAssistDropThroughTimer = 0;
    this.boltAssistMoving = false;
    this.boltAssistDecisionTimer = 0.25;
    this.boltAssistJumpCooldown = 0.28;
    this.boltAssistGoalX = spawnX;
    this.boltAssistGoalY = this.boltAssistY;
    this.boltAssistPlayerAnchorX = this.px;
    this.boltAssistPlayerAnchorY = anchorPlatY ?? this.py;
    this.boltAssistFlankSide = flankSide;
    this.boltAssistIdleScanTimer = 1.3 + Math.random() * 0.8;
    this.boltAssistStuckTimer = 0;
    this.boltAssistLastX = spawnX;
    this.boltAssistAnim = this.boltAssistGrounded ? 'idle' : 'fall';
    this.boltAssistFramePos = 0;
    this.boltAssistFrameElapsedMs = 0;
    this.boltAssistEventsFired = new Set();

    // Restore a helpful burst of Mana/Energy when Bolt drops in
    this.energy = Math.min(
      this.maxEnergy,
      this.energy + Math.round(18 * this.getManaGainMultiplier()),
    );
    this.spawnDustBurst(this.boltAssistX, this.boltAssistY - 48, 22, '#facc15');
    this.spawnDustBurst(this.boltAssistX, this.boltAssistY - 48, 12, '#fef9c3');
    gameAudio.playArchmageCast('blink');
    this.emitHudSnapshot();
    return true;
  }

  public canTriggerIceAttack(): boolean {
    if (this.gameState !== 'PLAYING' || this.debugOpts.manualMode || this.dialoguePaused) return false;
    if (!this.isIceUnlocked()) return false;
    if (this.iceAttackActive || this.finalAttackActive || this.iceRainActive) return false;
    return this.iceAttackCooldown <= 0;
  }

  private getShieldDurationSec(): number {
    return Math.min(4.25, 3.0 + (this.magicLevels.mana - 1) * 0.25);
  }

  private getShieldCooldownSec(): number {
    if (this.trainingMode) return 0.8;
    return Math.max(4.5, 7.5 - (this.magicLevels.mana - 1) * 0.5);
  }

  public canTriggerShield(): boolean {
    if (this.gameState !== 'PLAYING' || this.debugOpts.manualMode || this.dialoguePaused) return false;
    if (!this.isShieldUnlocked()) return false;
    if (this.finalAttackActive || this.iceRainActive) return false;
    return this.shieldTimer <= 0 && this.shieldCooldown <= 0;
  }

  public triggerShield(): boolean {
    if (!this.canTriggerShield()) return false;
    this.shieldTimer = this.getShieldDurationSec();
    this.shieldCooldown = this.getShieldCooldownSec();
    this.shieldFlashTimer = 0.2;
    gameAudio.playShieldActivate();
    this.spawnDustBurst(this.px, this.py - 56, 16, '#5eead4');
    this.emitHudSnapshot();
    return true;
  }

  public triggerIceAttack(): boolean {
    if (!this.canTriggerIceAttack()) return false;

    this.attacking = false;
    this.attackShotFired = false;
    this.attackFrameElapsedMs = 0;
    this.crouching = false;
    this.vx = 0;
    this.input.jumpBufferedTimer = 0;
    this.input.attackBufferedTimer = 0;

    this.iceAttackActive = true;
    this.iceAttackFrame = 0;
    this.iceAttackElapsedMs = 0;
    this.iceAttackCooldown = this.getIceCooldownSec();
    this.iceBossHitCooldown = 0;

    this.invulnTimer = Math.max(this.invulnTimer, 2.05);
    this.currentAnim = 'seranganEs';
    this.frameIndex = 0;
    this.animTimer = 0;
    this.lastStepFrame = -1;

    this.applyIceAttackFrameEvents(0);
    gameAudio.playIceCast();
    this.spawnDustBurst(this.px, this.py - 48, 14, '#7dd3fc');
    this.emitHudSnapshot();
    this.emitDebugSnapshot();
    return true;
  }

  private buildIceAttackDurations(): number[] {
    const seq = this.sprites.iceAttack.config.character.sequence;
    // Exact 2.00s (2000ms) total Ice Attack sequence across all 10 frames
    const target2000Ms = [240, 210, 110, 180, 135, 145, 380, 200, 190, 210];
    return seq.map((s, idx) => target2000Ms[s.frame] ?? target2000Ms[idx] ?? 200);
  }

  private applyIceAttackFrameEvents(frameIdx: number) {
    const cfg = this.sprites.iceAttack.config;
    const scale = PLAYER_SCALE * (cfg.meta.suggestedScale || 1);
    const dir: 1 | -1 = this.facing === 'right' ? 1 : -1;

    for (const ev of cfg.character.events) {
      if (ev.frame !== frameIdx) continue;
      if (ev.type === 'cameraShake') {
        const durMs = ev.durationMs ?? 240;
        this.triggerShake(durMs / 1000, durMs >= 250 ? 8 : 5);
        if (frameIdx === 3) {
          gameAudio.playIceSlam();
          this.spawnDustBurst(this.px + dir * 24, this.py - 6, 18, '#bae6fd');
        } else {
          gameAudio.playIceShatter();
          this.spawnDustBurst(this.px + dir * 90, this.py - 28, 20, '#e0f2fe');
        }
      } else if (ev.type === 'spawnEffect' && ev.effect) {
        const offX = ev.offset?.x ?? 0;
        const offY = ev.offset?.y ?? 0;
        const worldX = this.px + dir * offX * scale;
        const worldY = this.py + offY * scale;
        this.iceEffects.push({
          id: this.nextProjectileId++,
          effect: ev.effect,
          x: worldX,
          y: worldY,
          anchorX: this.px,
          anchorY: this.py,
          dir,
          elapsedMs: 0,
          durationMs: Math.max(110, Math.round((ev.durationMs ?? 180) * 0.85)),
          hitbox: ev.hitbox ?? null,
          hitHazardIds: [],
          bossHitApplied: false,
        });
        this.spawnDustBurst(worldX, worldY - 10, 8, '#38bdf8');
      }
    }
  }

  private getIceEffectWorldHitbox(ef: IceEffectEntity) {
    if (!ef.hitbox) return null;
    const scale = PLAYER_SCALE * (this.sprites.iceAttack.config.meta.suggestedScale || 1);
    const box = ef.hitbox;
    const w = box.width * scale;
    const h = box.height * scale;
    const left =
      ef.dir === 1 ? ef.anchorX + box.x * scale : ef.anchorX - (box.x + box.width) * scale;
    const top = ef.anchorY + box.y * scale;
    return {
      left,
      top,
      right: left + w,
      bottom: top + h,
      width: w,
      height: h,
    };
  }

  private isGolemBossBelowThreshold(): boolean {
    if (this.gameState !== 'PLAYING' || !this.boss) return false;
    if (this.boss.anim === 'defeat' || this.boss.hp <= 0) return false;
    return this.boss.hp / this.boss.maxHp <= 0.25;
  }

  public canTriggerFinalAttack(): boolean {
    if (this.trainingMode) {
      return (
        this.gameState === 'PLAYING' &&
        !this.debugOpts.manualMode &&
        !this.finalAttackActive &&
        !this.iceRainActive &&
        !this.iceAttackActive
      );
    }
    if (!this.isGolemBossBelowThreshold()) return false;
    if (this.finalAttackUsed || this.finalAttackActive || this.iceRainActive || this.iceAttackActive) return false;
    return true;
  }

  public canTriggerIceRain(): boolean {
    if (this.trainingMode) {
      return (
        this.gameState === 'PLAYING' &&
        !this.debugOpts.manualMode &&
        !this.iceRainActive &&
        !this.finalAttackActive &&
        !this.iceAttackActive
      );
    }
    if (!this.isGolemBossBelowThreshold()) return false;
    if (this.iceRainUsed || this.iceRainActive || this.finalAttackActive || this.iceAttackActive) return false;
    return true;
  }

  public triggerFinalAttack(): boolean {
    if (!this.canTriggerFinalAttack()) return false;
    const boss = this.boss!;
    if (Math.abs(boss.x - this.px) > 10) {
      this.facing = boss.x >= this.px ? 'right' : 'left';
    }

    this.attacking = false;
    this.attackShotFired = false;
    this.attackFrameElapsedMs = 0;
    this.iceAttackActive = false;
    this.iceRainActive = false;
    this.crouching = false;
    this.vx = 0;
    this.input.jumpBufferedTimer = 0;
    this.input.attackBufferedTimer = 0;

    this.finalAttackActive = true;
    this.finalAttackUsed = true;
    this.finalAttackFrame = 0;
    this.finalAttackElapsedMs = 0;
    this.finalAttackHitboxActive = false;
    this.finalAttackHitCooldown = 0;
    this.finalAttackHitBox = null;
    this.finalAttackExtendToEdge = false;

    this.invulnTimer = Math.max(this.invulnTimer, 3.6);
    this.currentAnim = 'finalAttack';
    this.frameIndex = 0;
    this.animTimer = 0;
    this.lastStepFrame = -1;

    this.applyFinalAttackFrameEvents(0);
    gameAudio.playFireball();
    this.spawnDustBurst(this.px, this.py - 60, 14, '#fb923c');
    this.emitHudSnapshot();
    this.emitDebugSnapshot();
    return true;
  }

  public triggerIceRain(): boolean {
    if (!this.canTriggerIceRain()) return false;
    const boss = this.boss!;
    if (Math.abs(boss.x - this.px) > 10) {
      this.facing = boss.x >= this.px ? 'right' : 'left';
    }

    this.attacking = false;
    this.attackShotFired = false;
    this.attackFrameElapsedMs = 0;
    this.iceAttackActive = false;
    this.finalAttackActive = false;
    this.crouching = false;
    this.vx = 0;
    this.input.jumpBufferedTimer = 0;
    this.input.attackBufferedTimer = 0;

    this.iceRainActive = true;
    this.iceRainUsed = true;
    this.iceRainFrame = 0;
    this.iceRainElapsedMs = 0;
    this.rainActive = false;
    this.rainElapsedMs = 0;
    this.rainFacingDir = this.facing === 'right' ? 1 : -1;
    this.rainSpawnAcc = { es_tunggal: 0, kelompok_kecil: 0, hujan_lebat: 0 };

    // invulnerable: true specified in hujan_es.json
    this.invulnTimer = Math.max(this.invulnTimer, 5.0);
    this.currentAnim = 'hujanEs';
    this.frameIndex = 0;
    this.animTimer = 0;
    this.lastStepFrame = -1;

    this.applyIceRainFrameEvents(0);
    gameAudio.playIceCast();
    this.spawnDustBurst(this.px, this.py - 60, 16, '#7dd3fc');
    this.emitHudSnapshot();
    this.emitDebugSnapshot();
    return true;
  }

  private buildIceRainDurations(): number[] {
    const seq = this.sprites.iceRain.config.character.sequence;
    return seq.map((s) => s.durationMs);
  }

  private applyIceRainFrameEvents(frameIdx: number) {
    const events = this.sprites.iceRain.config.character.events;
    for (const ev of events) {
      if (ev.frame !== frameIdx) continue;
      if (ev.type === 'cameraZoom') {
        this.startCameraZoom(ev.zoom ?? 1.0, ev.easeMs ?? 400);
      } else if (ev.type === 'cameraShake') {
        this.triggerShake((ev.durationMs ?? 250) / 1000, 7);
        gameAudio.playIceSlam();
      } else if (ev.type === 'startRain') {
        this.rainActive = true;
        this.rainElapsedMs = 0;
        this.rainFacingDir = this.facing === 'right' ? 1 : -1;
        this.rainSpawnAcc = { es_tunggal: 1, kelompok_kecil: 0, hujan_lebat: 0 };
        this.spawnDustBurst(this.px + this.rainFacingDir * 24, this.py - 165, 16, '#bae6fd');
        gameAudio.playComboShatter();
      }
    }
  }

  private buildFinalAttackDurations(): number[] {
    const cfg = this.sprites.finalAttack.config;
    const durations = new Array<number>(cfg.frames.length).fill(240);
    for (const phase of cfg.animation.phases) {
      for (let i = 0; i < phase.frames.length; i++) {
        const idx = phase.frames[i];
        durations[idx] = phase.durationsMs[i] ?? 240;
      }
    }
    return durations;
  }

  private triggerShake(durationSec: number, magnitude: number) {
    // Non-stacking max-merge: keep stronger active shake intact
    if (this.shakeTimer > 0 && magnitude < this.shakeMagnitude) {
      return;
    }
    if (this.shakeTimer <= 0 || magnitude > this.shakeMagnitude) {
      this.shakeMagnitude = magnitude;
      this.shakeDuration = Math.max(0.05, durationSec);
      this.shakeTimer = Math.max(this.shakeTimer, durationSec);
    } else {
      this.shakeTimer = Math.max(this.shakeTimer, durationSec);
      this.shakeDuration = Math.max(this.shakeDuration, this.shakeTimer);
    }
  }

  private startCameraZoom(targetZoom: number, easeMs: number) {
    this.camZoomFrom = this.camZoom;
    this.camZoomTarget = targetZoom;
    this.camZoomElapsed = 0;
    this.camZoomDuration = Math.max(0.01, easeMs / 1000);
  }

  private updateCameraZoom(dt: number) {
    if (this.camZoomDuration > 0 && this.camZoomElapsed < this.camZoomDuration) {
      this.camZoomElapsed = Math.min(this.camZoomDuration, this.camZoomElapsed + dt);
      const t = this.camZoomElapsed / this.camZoomDuration;
      const eased = 1 - Math.pow(1 - t, 3);
      this.camZoom = this.camZoomFrom + (this.camZoomTarget - this.camZoomFrom) * eased;
    } else {
      this.camZoom = this.camZoomTarget;
    }
  }

  private applyFinalAttackFrameEvents(frameIdx: number) {
    const events = this.sprites.finalAttack.config.events;
    for (const ev of events) {
      if (ev.frame !== frameIdx) continue;
      if (ev.type === 'cameraZoom') {
        this.startCameraZoom(ev.zoom ?? 1.0, ev.easeMs ?? 400);
      } else if (ev.type === 'cameraShake') {
        this.triggerShake((ev.durationMs ?? 900) / 1000, 11);
        gameAudio.playExplosion();
        const dir = this.facing === 'right' ? 1 : -1;
        this.spawnDustBurst(this.px + dir * 70, this.py - 84, 24, '#ffd447');
      } else if (ev.type === 'hitboxOn') {
        this.finalAttackHitboxActive = true;
        this.finalAttackHitBox = ev.box ?? null;
        this.finalAttackExtendToEdge = Boolean(ev.extendToScreenEdge);
        this.finalAttackHitCooldown = 0;
      } else if (ev.type === 'hitboxOff') {
        this.finalAttackHitboxActive = false;
        this.finalAttackHitBox = null;
        this.finalAttackExtendToEdge = false;
      }
    }
  }

  private syncBgmMode() {
    if (this.gameState === 'TITLE_MENU') {
      gameAudio.setBgmMode('title');
      return;
    }
    if (this.gameState === 'PAUSED') {
      gameAudio.setBgmMode('paused');
      return;
    }
    if (this.gameState !== 'PLAYING') {
      gameAudio.setBgmMode('silent');
      return;
    }
    if (this.level.isBossLevel && !this.trainingMode && this.boss && this.boss.anim !== 'defeat') {
      gameAudio.setBgmMode('boss');
    } else {
      gameAudio.setBgmMode('explore');
    }
  }

  private resetWorldState(targetState: GameState) {
    this.level = this.trainingMode
      ? generateTrainingArena()
      : generateLevel(this.loopCount, this.levelSeed, this.recentLevelSignatures);
    if (!this.trainingMode) {
      this.recordLevelSignature(this.level.signature);
    }
    this.art = this.getArtBank(this.level.biome);
    this.px = this.level.spawnX;
    this.py = this.level.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 'right';
    this.grounded = true;
    this.crouching = false;
    this.coyoteTimer = 0.1;
    this.airJumpsRemaining = 1;
    this.invulnTimer = 0;
    this.maxEnergy = this.getMaxEnergy();
    this.energy = this.maxEnergy;
    this.pendingMagicUpgrade = false;
    this.lastUpgradedMagic = null;
    this.spawnX = this.level.spawnX;
    this.spawnY = this.level.spawnY;
    this.checkpointIndex = 0;
    this.elapsedRunTime = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.shakeDuration = 0.24;
    this.shakeMagnitude = 0;
    this.particles = [];
    this.lightningBolts = [];
    this.fireballs = [];
    this.explosions = [];
    this.bossProjectiles = [];
    this.skyWarnings = [];
    this.manaOrbs = [];
    this.enemyProjectiles = [];
    this.defeatedHazards = 0;
    this.attacking = false;
    this.attackShotFired = false;
    this.attackFrameElapsedMs = 0;
    this.finalAttackActive = false;
    this.finalAttackUsed = false;
    this.finalAttackFrame = 0;
    this.finalAttackElapsedMs = 0;
    this.finalAttackHitboxActive = false;
    this.finalAttackHitCooldown = 0;
    this.finalAttackHitBox = null;
    this.finalAttackExtendToEdge = false;
    this.iceRainActive = false;
    this.iceRainUsed = false;
    this.iceRainFrame = 0;
    this.iceRainElapsedMs = 0;
    this.rainActive = false;
    this.rainElapsedMs = 0;
    this.rainFacingDir = 1;
    this.rainSpawnAcc = { es_tunggal: 0, kelompok_kecil: 0, hujan_lebat: 0 };
    this.iceRainProjectiles = [];
    this.iceRainGroundEffects = [];
    this.iceAttackActive = false;
    this.iceAttackFrame = 0;
    this.iceAttackElapsedMs = 0;
    this.iceAttackCooldown = 0;
    this.iceEffects = [];
    this.iceBossHitCooldown = 0;
    this.shieldTimer = 0;
    this.shieldCooldown = 0;
    this.shieldFlashTimer = 0;
    this.boltAssistActive = false;
    this.boltAssistCooldown = 0;
    this.boltAssistTimer = 0;
    this.boltAssistVy = 0;
    this.boltAssistGrounded = true;
    this.boltAssistDropThroughTimer = 0;
    this.boltAssistMoving = false;
    this.boltAssistDecisionTimer = 0;
    this.boltAssistJumpCooldown = 0;
    this.boltAssistGoalX = 0;
    this.boltAssistGoalY = GROUND_Y;
    this.boltAssistPlayerAnchorX = 0;
    this.boltAssistPlayerAnchorY = GROUND_Y;
    this.boltAssistFlankSide = -1;
    this.boltAssistIdleScanTimer = 1.6;
    this.boltAssistStuckTimer = 0;
    this.boltAssistLastX = 0;
    this.boltAssistState = 'chase';
    this.boltAssistPhaseTimer = 0;
    this.boltAssistAttackIndex = 0;
    this.boltAssistAttackHitDone = false;
    this.boltAssistSecondHitDone = false;
    this.boltDefeatedHold = false;
    this.homeCrystal = null;
    this.finalBossEndingHold = false;
    this.boltCompActive = this.isFinalBossCompanionMode();
    const baseGroundForBolt = this.level.bossSpawnY ?? this.level.spawnY ?? GROUND_Y;
    this.boltCompX = Math.max(
      this.level.arenaMinX ?? 110,
      this.level.spawnX + 86,
    );
    this.boltCompY = baseGroundForBolt;
    this.boltCompVy = 0;
    this.boltCompDir = 1;
    this.boltCompGrounded = true;
    this.boltCompAnim = 'idle';
    this.boltCompFramePos = 0;
    this.boltCompFrameElapsedMs = 0;
    this.boltCompEventsFired = new Set();
    this.boltCompTargetPlatIdx = -1;
    this.boltCompDecisionTimer = 0.3;
    this.boltCompDropThroughTimer = 0;
    this.boltCompStuckTimer = 0;
    this.boltCompLastX = this.boltCompX;
    this.boltCompAttackCd = 0.35;
    this.boltCompAttackTimer = 0;
    this.boltCompAttackHitDone = false;
    this.boltCompSecondHitDone = false;
    this.boltCompBlinkCd = 0;
    this.boltCompBossHitCooldown = 0;
    this.boltCompDashFxTimer = 0;
    this.boltActiveEffects = [];
    this.currentAnim = 'idle';
    this.animTimer = 0;
    this.frameIndex = 0;
    this.camX = 0;
    this.camZoom = 1;
    this.camZoomFrom = 1;
    this.camZoomTarget = 1;
    this.camZoomElapsed = 0;
    this.camZoomDuration = 0;

    if (this.level.isBossLevel) {
      const bossKind: BossKind = this.level.bossKind ?? 'stone_golem';
      const bossTier = Math.max(1, Math.floor(this.loopCount / 5));
      const maxHp =
        bossKind === 'final_boss'
          ? 1250
          : this.trainingMode
            ? 800
            : bossKind === 'bolt'
              ? 145
              : bossKind === 'stone_golem'
                ? 120 + (bossTier - 1) * 45
                : bossKind === 'crystal_archmage'
                  ? 135 + (bossTier - 1) * 45
                  : bossKind === 'ember_wyvern'
                    ? 165 + (bossTier - 1) * 45
                    : bossKind === 'storm_colossus'
                      ? 185 + (bossTier - 1) * 45
                      : 205 + (bossTier - 1) * 45;
      const baseGroundY = this.level.bossSpawnY ?? GROUND_Y;
      const spawnY =
        bossKind === 'stone_golem' || bossKind === 'bolt'
          ? baseGroundY
          : bossKind === 'final_boss'
            ? baseGroundY - 72
            : bossKind === 'ember_wyvern'
              ? baseGroundY - 122
              : baseGroundY - 96;
      const spawnX = this.level.bossSpawnX ?? 1040;
      this.boss = {
        kind: bossKind,
        x: spawnX,
        y: spawnY,
        vx: 0,
        facing: 'left',
        hp: maxHp,
        maxHp,
        anim: 'idle',
        framePos: 0,
        frameElapsedMs: 0,
        stateTimer: 0,
        idleDuration: 0.75,
        walkDuration: 0,
        attackCooldown: 1.0,
        staggerCooldown: 0,
        hurtFlashTimer: 0,
        chilledTimer: 0,
        teleportFlash: 0,
        castKind: null,
        archTargetX: spawnX,
        archTargetY: spawnY,
        slamHitApplied: false,
        slamShakeFired: false,
        projectileFired: false,
        defeatHoldTimer: 0,
        defeatFinished: false,
        boltAnim: 'idle',
        boltFramePos: 0,
        boltFrameElapsedMs: 0,
        boltVy: 0,
        boltGrounded: true,
        boltDashTargetX: spawnX,
        boltDefeatDialogueSent: false,
        boltEventsFired: new Set(),
        boltHitCooldowns: {},
        finalAnim: 'idle',
        finalSeqIndex: 0,
        finalSeqElapsedMs: 0,
        finalPhase: 1,
        finalPhase2Done: false,
        finalEventsFired: new Set(),
        finalDecisionCooldown: 0.85,
        finalLastAttack: null,
        finalHitCooldowns: {},
        finalWalkTargetX: spawnX,
        finalActiveEffects: [],
      };
    } else {
      this.boss = null;
    }

    this.clearInputs();

    this.gameState = targetState;
    this.syncBgmMode();
    this.callbacks.onStateChange(targetState);
    this.emitHudSnapshot();
    this.emitDebugSnapshot();
  }

  private update(dt: number) {
    this.simTime += dt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.gameState === 'TITLE_MENU') {
      // Gentle cinematic pan across the sunlit meadow & floating islands
      this.camX = 120 + Math.sin(this.simTime * 0.22) * 120;
      this.updateAnimation(dt);
      this.updateParticles(dt);
      return;
    }

    if (this.gameState !== 'PLAYING' || this.dialoguePaused) {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.elapsedRunTime += dt;
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.input.jumpBufferedTimer > 0) {
      this.input.jumpBufferedTimer = Math.max(0, this.input.jumpBufferedTimer - dt);
    }
    if (this.input.attackBufferedTimer > 0) {
      this.input.attackBufferedTimer = Math.max(0, this.input.attackBufferedTimer - dt);
    }

    if (this.iceAttackCooldown > 0) {
      this.iceAttackCooldown = Math.max(0, this.iceAttackCooldown - dt);
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    }
    if (this.shieldCooldown > 0) {
      this.shieldCooldown = Math.max(0, this.shieldCooldown - dt);
    }
    if (this.shieldFlashTimer > 0) {
      this.shieldFlashTimer = Math.max(0, this.shieldFlashTimer - dt);
    }
    if (this.boltAssistCooldown > 0) {
      this.boltAssistCooldown = Math.max(0, this.boltAssistCooldown - dt);
    }

    if (!this.debugOpts.manualMode) {
      const lockedBySpecial = this.isActionInputLocked();
      if (lockedBySpecial) {
        this.input.attackBufferedTimer = 0;
        this.input.jumpBufferedTimer = 0;
      } else if (this.input.attackBufferedTimer > 0 && !this.attacking) {
        this.input.attackBufferedTimer = 0;
        this.startAttackAnimation();
      }
      this.updatePhysics(dt);
      this.updateWorldInteractions(dt);
      this.updateManaOrbs(dt);
      this.updateIceEffects(dt);
      this.updateFinalAttackCombat(dt);
      this.updateIceRain(dt);
      this.updateBoltAssist(dt);
      this.updateBoltCompanion(dt);
      this.updateBoltEffects(dt);
      this.updateBoss(dt);
      this.updateHomeCrystal(dt);
      this.updateSkyWarnings(dt);
      this.updateBossProjectiles(dt);
      this.updateEnemyProjectiles(dt);
    } else {
      // Still allow camera and world animations while testing sprite frames
      this.updateHazards(dt);
      this.updateIceRain(dt);
    }

    this.updateAnimation(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);
    this.updateCameraZoom(dt);

    // Smooth camera follow
    const targetCamX = Math.max(0, Math.min(this.level.worldWidth - this.viewW, this.px - this.viewW * 0.38));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8.5);

    this.hudSyncAccumulator += dt;
    if (this.hudSyncAccumulator >= 0.08) {
      this.hudSyncAccumulator = 0;
      this.emitHudSnapshot();
      this.emitDebugSnapshot();
    }
  }

  private hasOverheadClearance(x: number, footY: number): boolean {
    const halfW = STAND_W / 2;
    const headTop = footY - STAND_H;
    const crouchTop = footY - CROUCH_H;
    for (const p of this.level.platforms) {
      if (p.oneWay) continue;
      if (x + halfW > p.x && x - halfW < p.x + p.w) {
        const pBottom = p.y + p.h;
        if (pBottom > headTop && p.y < crouchTop) {
          return false;
        }
      }
    }
    return true;
  }

  private updatePhysics(dt: number) {
    const wasGrounded = this.grounded;
    const lockedBySpecial = this.isActionInputLocked();

    // Determine crouch state (held down on ground, or forced by low archway ceiling)
    const wantsCrouch = !lockedBySpecial && this.grounded && this.input.down;
    const forcedCrouch = this.crouching && !this.hasOverheadClearance(this.px, this.py);
    this.crouching = !lockedBySpecial && (wantsCrouch || forcedCrouch);

    // Horizontal movement
    const dir = lockedBySpecial ? 0 : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    if (dir !== 0) {
      this.facing = dir > 0 ? 'right' : 'left';
      const maxSpeed = this.crouching ? CROUCH_RUN_SPEED : MAX_RUN_SPEED;
      const accel = this.grounded ? MOVE_ACCEL : AIR_ACCEL;
      this.vx += dir * accel * dt;
      if (Math.abs(this.vx) > maxSpeed) {
        this.vx = Math.sign(this.vx) * maxSpeed;
      }
    } else {
      const decel = GROUND_FRICTION * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel;
      }
    }

    // Coyote time & reset air jump while grounded
    if (this.grounded) {
      this.coyoteTimer = 0.11;
      this.airJumpsRemaining = 1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Jump & Double Jump execution (ground/coyote jump first, then 1 mid-air double jump)
    if (!lockedBySpecial && this.input.jumpBufferedTimer > 0 && this.hasOverheadClearance(this.px, this.py)) {
      if (this.coyoteTimer > 0) {
        this.vy = JUMP_VELOCITY;
        this.grounded = false;
        this.crouching = false;
        this.coyoteTimer = 0;
        this.input.jumpBufferedTimer = 0;
        if (!this.attacking) {
          this.setAnimation('lompat');
        }
        gameAudio.playJump();
        this.spawnDustBurst(this.px, this.py, 7, '#d9f0c2');
      } else if (this.airJumpsRemaining > 0) {
        this.vy = Math.round(JUMP_VELOCITY * 0.94);
        this.grounded = false;
        this.crouching = false;
        this.airJumpsRemaining -= 1;
        this.input.jumpBufferedTimer = 0;
        if (!this.attacking) {
          this.setAnimation('lompat');
        }
        gameAudio.playJump();
        this.spawnDustBurst(this.px, this.py - 4, 10, '#8ce6ff');
      }
    }

    // Variable jump height (short hop when releasing jump early)
    if (!this.input.jumpHeld && this.vy < -220) {
      this.vy += GRAVITY * 1.45 * dt;
    }

    // Gravity
    this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);

    const activeW = this.crouching ? CROUCH_W : STAND_W;
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const halfW = activeW / 2;

    // Move X & resolve solid walls
    this.px += this.vx * dt;
    this.px = Math.max(28, Math.min(this.level.worldWidth - 28, this.px));

    for (const p of this.level.platforms) {
      if (p.oneWay) continue;
      if (this.py > p.y + 4 && this.py - activeH < p.y + p.h - 4) {
        if (this.px + halfW > p.x && this.px - halfW < p.x + p.w) {
          if (this.vx > 0) {
            this.px = p.x - halfW;
            this.vx = 0;
          } else if (this.vx < 0) {
            this.px = p.x + p.w + halfW;
            this.vx = 0;
          }
        }
      }
    }

    // Move Y & resolve floors/ceilings
    const prevY = this.py;
    this.py += this.vy * dt;
    this.grounded = false;

    for (const p of this.level.platforms) {
      if (this.px + halfW <= p.x + 2 || this.px - halfW >= p.x + p.w - 2) continue;

      if (p.kind === 'stairs') {
        // Smooth ascending or descending step surface matching randomized stair coordinates
        const t = Math.max(0, Math.min(1, (this.px - p.x) / p.w));
        const ratio = (p.stairDir ?? 'up') === 'up' ? 1 - t : t;
        const stairSurfaceY = p.y + p.h * ratio;
        const onDownSlope = wasGrounded && this.vy >= 0 && Math.abs(prevY - stairSurfaceY) <= 10;
        if (this.vy >= 0 && prevY <= stairSurfaceY + 14 && (this.py >= stairSurfaceY || onDownSlope)) {
          this.py = stairSurfaceY;
          this.vy = 0;
          this.grounded = true;
        }
        continue;
      }

      if (this.vy >= 0) {
        // Landing on top of platform
        if (prevY <= p.y + 10 && this.py >= p.y) {
          this.py = p.y;
          this.vy = 0;
          this.grounded = true;
        }
      } else if (!p.oneWay) {
        // Hitting underside of solid arch / ceiling
        const prevHead = prevY - activeH;
        const currHead = this.py - activeH;
        const pBottom = p.y + p.h;
        if (prevHead >= pBottom - 10 && currHead <= pBottom) {
          this.py = pBottom + activeH;
          this.vy = 20;
        }
      }
    }

    // Landing feedback & transition from lompat -> idle/jalan/jongkok
    if (!wasGrounded && this.grounded) {
      this.airJumpsRemaining = 1;
      gameAudio.playLand();
      this.spawnDustBurst(this.px, this.py, 8, '#cbe8b4');
    }

    // Falling into chasm below world
    if (this.py > LOGICAL_HEIGHT + 90) {
      this.applyDamage(25, true);
      return;
    }

    // Select automatic gameplay animation unless attacking or executing a locked special skill
    if (!this.attacking && !this.finalAttackActive && !this.iceRainActive && !this.iceAttackActive) {
      const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      const targetAnim: AnimationName = !this.grounded
        ? 'lompat'
        : this.crouching
          ? moveDir !== 0
            ? 'jongkokJalan'
            : 'jongkok'
          : Math.abs(this.vx) > 16
            ? 'jalan'
            : 'idle';

      if (targetAnim !== this.currentAnim) {
        this.setAnimation(targetAnim);
      }
    }
  }

  private startAttackAnimation() {
    this.attacking = true;
    this.attackShotFired = false;
    this.attackFrameElapsedMs = 0;
    this.currentAnim = 'serangan';
    this.animTimer = 0;
    this.frameIndex = 0;
    this.lastStepFrame = -1;
  }

  private spawnFireballFromPlayer() {
    const cfg = this.sprites.attack.config;
    const scale = cfg.skala * PLAYER_SCALE;
    const dir: 1 | -1 = this.facing === 'right' ? 1 : -1;
    const [offX, offY] = cfg.serangan.tembak.offset;
    const spawnX = this.px + dir * offX * scale;
    const spawnY = this.py + offY * scale;

    this.fireballs.push({
      id: this.nextProjectileId++,
      x: spawnX,
      y: spawnY,
      spawnX,
      dir,
      frameIndex: 0,
      frameElapsedMs: 0,
    });
    gameAudio.playFireball();
    this.spawnDustBurst(spawnX, spawnY, 8, '#ffd447');
  }

  private spawnExplosion(x: number, y: number, dir: 1 | -1) {
    this.explosions.push({
      id: this.nextProjectileId++,
      x,
      y,
      dir,
      frameIndex: 0,
      frameElapsedMs: 0,
    });
    gameAudio.playExplosion();
    this.spawnDustBurst(x, y, 16, '#ff7a22');
  }

  private updateProjectiles(dt: number) {
    const cfg = this.sprites.attack.config;
    const bolaDef = cfg.bolaApi;
    const ledakanDef = cfg.ledakan;
    const dtMs = dt * 1000;
    const fireSpeed = bolaDef.kecepatan * this.getFireballSpeedMult();
    const baseFireDmg = this.getFireballDamage();

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.x += fb.dir * fireSpeed * dt;

      // Advance bolaApi frame according to durasiMs (loop: false, tahanFrameTerakhir: true)
      if (fb.frameIndex < bolaDef.frames.length - 1 || !bolaDef.tahanFrameTerakhir) {
        fb.frameElapsedMs += dtMs;
        const currentDur = bolaDef.frames[fb.frameIndex]?.durasiMs ?? 90;
        if (fb.frameElapsedMs >= currentDur) {
          fb.frameElapsedMs -= currentDur;
          if (fb.frameIndex < bolaDef.frames.length - 1) {
            fb.frameIndex++;
          } else if (bolaDef.loop) {
            fb.frameIndex = 0;
          }
        }
      }

      // Check collision with hazards
      let exploded = false;
      for (let hIdx = this.level.hazards.length - 1; hIdx >= 0; hIdx--) {
        const h = this.level.hazards[hIdx];
        const hoverY = h.y + Math.sin(this.simTime * 4 + h.phase) * 4;
        const dx = fb.x - h.x;
        const dy = fb.y - hoverY;
        const hitR = h.radius + 34;
        if (dx * dx + dy * dy <= hitR * hitR) {
          const isChilled = (h.chilledTimer ?? 0) > 0;
          const shatterBonus = isChilled ? 12 + (this.magicLevels.ice - 1) * 3 : 0;
          if (isChilled) {
            h.chilledTimer = 0;
          }
          h.hp = Math.max(0, h.hp - (baseFireDmg + shatterBonus));
          this.spawnExplosion(fb.x, fb.y, fb.dir);
          this.fireballs.splice(i, 1);

          if (isChilled) {
            this.score += 60;
            gameAudio.playComboShatter();
            this.spawnDustBurst(h.x, hoverY, 16, '#67e8f9');
            this.spawnDustBurst(h.x, hoverY, 12, '#fb923c');
          }

          if (h.hp <= 0) {
            const rewardScore = h.maxHp >= 45 ? 260 : h.maxHp >= 30 ? 200 : 100;
            const rewardEnergy = Math.round(
              (h.maxHp >= 45 ? 18 : h.maxHp >= 30 ? 14 : 10) * this.getManaGainMultiplier(),
            );
            if (h.maxHp >= 30) {
              this.spawnManaOrb(h.x, hoverY - 8, h.maxHp >= 45 ? 22 : 16);
            }
            this.level.hazards.splice(hIdx, 1);
            this.defeatedHazards++;
            this.score += rewardScore;
            this.energy = Math.min(this.maxEnergy, this.energy + rewardEnergy);
            this.hitstopTimer = isChilled ? 0.05 : 0.035;
            this.triggerShake(isChilled ? 0.18 : 0.14, isChilled ? 6 : 4);
          } else {
            h.hurtFlashTimer = 0.22;
            h.x = Math.max(h.minX, Math.min(h.maxX, h.x + fb.dir * 10));
            this.score += 25;
            this.hitstopTimer = 0.025;
            this.triggerShake(0.1, 3);
            gameAudio.playArmorHit();
            this.spawnDustBurst(h.x, hoverY, 10, h.kind === 'frost_knight' ? '#7dd3fc' : '#fbbf24');
          }
          this.emitHudSnapshot();
          exploded = true;
          break;
        }
      }
      if (exploded) continue;

      // Check collision with active Boss hurtbox (Stone Golem, Archmage, Final Boss, etc.)
      if (this.boss && this.boss.anim !== 'defeat' && !this.isBossInvulnerable(this.boss)) {
        const hurtRect = this.getBossHurtRect(this.boss);
        const closestX = Math.max(hurtRect.left, Math.min(fb.x, hurtRect.right));
        const closestY = Math.max(hurtRect.top, Math.min(fb.y, hurtRect.bottom));
        const dx = fb.x - closestX;
        const dy = fb.y - closestY;
        if (dx * dx + dy * dy <= 22 * 22) {
          const isChilled = this.boss.chilledTimer > 0;
          const shatterBonus = isChilled ? 14 + (this.magicLevels.ice - 1) * 3 : 0;
          if (isChilled) {
            this.boss.chilledTimer = 0;
          }
          this.boss.hp = Math.max(0, this.boss.hp - (baseFireDmg + shatterBonus));
          this.boss.hurtFlashTimer = 0.18;
          this.score += isChilled ? 95 : 25;
          this.energy = Math.min(
            this.maxEnergy,
            this.energy + Math.round(6 * this.getManaGainMultiplier()),
          );
          this.hitstopTimer = isChilled ? 0.055 : 0.035;
          this.triggerShake(isChilled ? 0.2 : 0.14, isChilled ? 6 : 4);
          this.spawnExplosion(fb.x, fb.y, fb.dir);
          if (isChilled) {
            gameAudio.playComboShatter();
            this.spawnDustBurst(fb.x, fb.y, 16, '#67e8f9');
          } else {
            this.spawnDustBurst(fb.x, fb.y, 8, '#cbd5e1');
          }
          this.fireballs.splice(i, 1);

          if (this.boss.hp <= 0) {
            this.handleBossDefeated(this.boss, '#ffd95e');
          } else if (this.boss.kind === 'final_boss') {
            this.onFinalBossHitReaction(this.boss, false);
          } else if (
            this.boss.kind === 'stone_golem' &&
            (this.boss.anim === 'idle' || this.boss.anim === 'walk') &&
            this.boss.staggerCooldown <= 0
          ) {
            this.setBossAnim(this.boss, 'hurt');
            this.boss.staggerCooldown = 1.4;
          }

          this.emitHudSnapshot();
          exploded = true;
        }
      }
      if (exploded) continue;

      // Check collision with solid obstacles/walls
      for (const p of this.level.platforms) {
        if (p.oneWay) continue;
        if (fb.x >= p.x && fb.x <= p.x + p.w && fb.y >= p.y && fb.y <= p.y + p.h) {
          this.spawnExplosion(fb.x, fb.y, fb.dir);
          this.fireballs.splice(i, 1);
          exploded = true;
          break;
        }
      }
      if (exploded) continue;

      // Max travel distance or world boundary
      if (Math.abs(fb.x - fb.spawnX) >= 620 || fb.x < 0 || fb.x > this.level.worldWidth) {
        this.spawnExplosion(fb.x, fb.y, fb.dir);
        this.fireballs.splice(i, 1);
      }
    }

    // Update active explosions (ledakan)
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.frameElapsedMs += dtMs;
      const dur = ledakanDef.frames[ex.frameIndex]?.durasiMs ?? 180;
      if (ex.frameElapsedMs >= dur) {
        ex.frameElapsedMs -= dur;
        if (ex.frameIndex < ledakanDef.frames.length - 1) {
          ex.frameIndex++;
        } else {
          this.explosions.splice(i, 1);
        }
      }
    }
  }

  private setAnimation(next: AnimationName) {
    if (next !== 'serangan') {
      this.attacking = false;
      this.attackShotFired = false;
      this.attackFrameElapsedMs = 0;
    }
    this.currentAnim = next;
    this.animTimer = 0;
    this.frameIndex = 0;
    this.lastStepFrame = -1;
  }

  private getFinalAttackWorldHitbox() {
    if (!this.finalAttackActive || !this.finalAttackHitboxActive || !this.finalAttackHitBox) {
      return null;
    }
    const cfg = this.sprites.finalAttack.config;
    const scale = PLAYER_SCALE * (cfg.meta.suggestedScale || 1);
    const dir: 1 | -1 = this.facing === 'right' ? 1 : -1;
    const box = this.finalAttackHitBox;

    const zoomFactor = Math.min(1, Math.max(0.5, this.camZoom));
    const worldLeftEdge = this.camX - this.viewW * (1 / zoomFactor - 1) * 0.5 - 240;
    const worldRightEdge = this.camX + this.viewW / zoomFactor + 240;

    let left: number;
    let right: number;
    if (dir === 1) {
      left = this.px + box.x * scale;
      right = this.finalAttackExtendToEdge
        ? Math.max(left + box.width * scale, worldRightEdge)
        : left + box.width * scale;
    } else {
      right = this.px - box.x * scale;
      left = this.finalAttackExtendToEdge
        ? Math.min(right - box.width * scale, worldLeftEdge)
        : right - box.width * scale;
    }

    const top = this.py + box.y * scale;
    const bottom = top + box.height * scale;
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  private updateIceEffects(dt: number) {
    if (this.iceBossHitCooldown > 0) {
      this.iceBossHitCooldown = Math.max(0, this.iceBossHitCooldown - dt);
    }
    if (this.iceEffects.length === 0) return;

    const dtMs = dt * 1000;
    for (let i = this.iceEffects.length - 1; i >= 0; i--) {
      const ef = this.iceEffects[i];
      ef.elapsedMs += dtMs;

      const hitRect = this.getIceEffectWorldHitbox(ef);
      if (hitRect) {
        // Shatter incoming boss projectiles inside active ice spikes
        for (let bIdx = this.bossProjectiles.length - 1; bIdx >= 0; bIdx--) {
          const proj = this.bossProjectiles[bIdx];
          if (
            proj.x >= hitRect.left &&
            proj.x <= hitRect.right &&
            proj.y >= hitRect.top &&
            proj.y <= hitRect.bottom
          ) {
            this.spawnDustBurst(proj.x, proj.y, 10, '#bae6fd');
            this.bossProjectiles.splice(bIdx, 1);
          }
        }

        // Shatter incoming new-enemy projectiles inside active ice spikes
        for (let eIdx = this.enemyProjectiles.length - 1; eIdx >= 0; eIdx--) {
          const proj = this.enemyProjectiles[eIdx];
          if (
            proj.x >= hitRect.left - proj.radius &&
            proj.x <= hitRect.right + proj.radius &&
            proj.y >= hitRect.top - proj.radius &&
            proj.y <= hitRect.bottom + proj.radius
          ) {
            this.spawnDustBurst(proj.x, proj.y, 8, '#bae6fd');
            this.enemyProjectiles.splice(eIdx, 1);
          }
        }

        // Damage or defeat enemies overlapping ice spikes (one hit per enemy per spike entity)
        for (let hIdx = this.level.hazards.length - 1; hIdx >= 0; hIdx--) {
          const h = this.level.hazards[hIdx];
          if (ef.hitHazardIds.includes(h.id)) continue;
          const hoverY = h.y + Math.sin(this.simTime * 4 + h.phase) * 4;
          const closestX = Math.max(hitRect.left, Math.min(h.x, hitRect.right));
          const closestY = Math.max(hitRect.top, Math.min(hoverY, hitRect.bottom));
          const dx = h.x - closestX;
          const dy = hoverY - closestY;
          if (dx * dx + dy * dy <= (h.radius + 8) * (h.radius + 8)) {
            ef.hitHazardIds.push(h.id);
            const iceDmg =
              (ef.effect === 'duri_besar' ? 28 : ef.effect === 'duri_sedang' ? 22 : 16) +
              this.getIceBonusDamage();
            h.hp = Math.max(0, h.hp - iceDmg);

            if (h.hp <= 0) {
              const rewardScore = h.maxHp >= 45 ? 280 : h.maxHp >= 30 ? 220 : 120;
              const rewardEnergy = Math.round(
                (h.maxHp >= 45 ? 16 : h.maxHp >= 30 ? 12 : 8) * this.getManaGainMultiplier(),
              );
              if (h.maxHp >= 30) {
                this.spawnManaOrb(h.x, hoverY - 8, h.maxHp >= 45 ? 22 : 16);
              }
              this.level.hazards.splice(hIdx, 1);
              this.defeatedHazards++;
              this.score += rewardScore;
              this.energy = Math.min(this.maxEnergy, this.energy + rewardEnergy);
              this.hitstopTimer = 0.03;
              this.triggerShake(0.14, 4);
              gameAudio.playIceShatter();
              this.spawnDustBurst(h.x, hoverY, 16, '#7dd3fc');
            } else {
              h.hurtFlashTimer = 0.22;
              h.chilledTimer = 4.2;
              this.score += 35;
              this.hitstopTimer = 0.025;
              this.triggerShake(0.11, 3);
              gameAudio.playArmorHit();
              this.spawnDustBurst(h.x, hoverY, 10, '#bae6fd');
            }
            this.emitHudSnapshot();
          }
        }

        // Hit active Boss respecting hitCooldown (and apply Chilled slow/combo prime)
        if (
          this.boss &&
          this.boss.anim !== 'defeat' &&
          !this.isBossInvulnerable(this.boss) &&
          !ef.bossHitApplied &&
          this.iceBossHitCooldown <= 0
        ) {
          const hurtRect = this.getBossHurtRect(this.boss);
          if (
            hitRect.right > hurtRect.left &&
            hitRect.left < hurtRect.right &&
            hitRect.bottom > hurtRect.top &&
            hitRect.top < hurtRect.bottom
          ) {
            ef.bossHitApplied = true;
            this.iceBossHitCooldown = 0.2;
            const iceDmg =
              (ef.effect === 'duri_besar' ? 28 : ef.effect === 'duri_sedang' ? 22 : 16) +
              this.getIceBonusDamage();
            this.boss.hp = Math.max(0, this.boss.hp - iceDmg);
            this.boss.hurtFlashTimer = 0.24;
            this.boss.chilledTimer = 4.2;
            this.score += 65;
            this.energy = Math.min(
              this.maxEnergy,
              this.energy + Math.round(6 * this.getManaGainMultiplier()),
            );
            this.hitstopTimer = 0.045;
            this.triggerShake(0.22, 6);
            gameAudio.playIceShatter();

            const impactX = Math.max(hurtRect.left, Math.min(hurtRect.right, ef.x));
            const impactY = (hurtRect.top + hurtRect.bottom) * 0.55;
            this.spawnDustBurst(impactX, impactY, 18, '#bae6fd');

            if (this.boss.hp <= 0) {
              this.handleBossDefeated(this.boss, '#7dd3fc');
            } else if (this.boss.kind === 'final_boss') {
              this.onFinalBossHitReaction(this.boss, true);
            } else if (
              this.boss.kind === 'stone_golem' &&
              (this.boss.anim === 'idle' || this.boss.anim === 'walk') &&
              this.boss.staggerCooldown <= 0
            ) {
              this.setBossAnim(this.boss, 'hurt');
              this.boss.staggerCooldown = 1.4;
            }
            this.emitHudSnapshot();
          }
        }
      }

      if (ef.elapsedMs >= ef.durationMs) {
        this.iceEffects.splice(i, 1);
      }
    }
  }

  private updateFinalAttackCombat(dt: number) {
    if (this.finalAttackHitCooldown > 0) {
      this.finalAttackHitCooldown = Math.max(0, this.finalAttackHitCooldown - dt);
    }

    const beamRect = this.getFinalAttackWorldHitbox();
    if (!beamRect) return;

    // Vaporize incoming boss projectiles caught inside the beam
    for (let i = this.bossProjectiles.length - 1; i >= 0; i--) {
      const proj = this.bossProjectiles[i];
      if (
        proj.x >= beamRect.left &&
        proj.x <= beamRect.right &&
        proj.y >= beamRect.top &&
        proj.y <= beamRect.bottom
      ) {
        this.spawnDustBurst(proj.x, proj.y, 10, '#ffd447');
        this.bossProjectiles.splice(i, 1);
      }
    }

    // Apply Final Attack beam hit to active Boss (with hitCooldown guard)
    if (
      this.boss &&
      this.boss.anim !== 'defeat' &&
      !this.isBossInvulnerable(this.boss) &&
      this.finalAttackHitCooldown <= 0
    ) {
      const hurtRect = this.getBossHurtRect(this.boss);

      if (
        beamRect.right > hurtRect.left &&
        beamRect.left < hurtRect.right &&
        beamRect.bottom > hurtRect.top &&
        beamRect.top < hurtRect.bottom
      ) {
        this.finalAttackHitCooldown = 0.45;
        const damage = Math.max(60, Math.ceil(this.boss.maxHp * 0.35)) + (this.magicLevels.fire - 1) * 8;
        this.boss.hp = Math.max(0, this.boss.hp - damage);
        this.boss.hurtFlashTimer = 0.32;
        this.score += 150;
        this.hitstopTimer = 0.055;
        this.triggerShake(0.45, 10);

        const impactX = Math.max(hurtRect.left, Math.min(hurtRect.right, this.boss.x));
        const impactY = (hurtRect.top + hurtRect.bottom) * 0.5;
        this.spawnExplosion(impactX, impactY, this.facing === 'right' ? 1 : -1);
        this.spawnDustBurst(impactX, impactY, 22, '#ffd95e');

        if (this.boss.hp <= 0) {
          this.handleBossDefeated(this.boss, '#ffd95e', 1000, 35);
        } else if (this.boss.kind === 'final_boss') {
          this.onFinalBossHitReaction(this.boss, true);
        } else if (
          this.boss.kind === 'stone_golem' &&
          (this.boss.anim === 'idle' || this.boss.anim === 'walk')
        ) {
          this.setBossAnim(this.boss, 'hurt');
          this.boss.staggerCooldown = 1.6;
        }
        this.emitHudSnapshot();
      }
    }
  }

  private updateIceRain(dt: number) {
    const rainCfg = this.sprites.iceRain.config.rain.hujan_es;
    const scale = PLAYER_SCALE * (this.sprites.iceRain.config.meta.suggestedScale || 1.1);
    const arenaGroundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;

    // 1. Spawning falling ice projectiles during active rain phase
    if (this.rainActive) {
      this.rainElapsedMs += dt * 1000;
      if (this.rainElapsedMs >= (rainCfg.durationMs ?? 2600)) {
        this.rainActive = false;
      }

      // Spawn right above the character and drop a long vertical distance without reaching too far forward
      const offMinX = -45;
      const offMaxX = 180;
      const dir = this.rainFacingDir;
      const minX = dir === 1 ? this.px + offMinX : this.px - offMaxX;
      const maxX = dir === 1 ? this.px + offMaxX : this.px - offMinX;
      const baseSpawnY = Math.min(-100, arenaGroundY - 580);

      // Steep diagonal (~13°) gives a dramatic tall fall while keeping forward landing tight
      const clampedAngleDeg = Math.min(Math.abs(rainCfg.angleDeg || 20), 13);
      const rad = (clampedAngleDeg * Math.PI) / 180;
      const fallSpeed = rainCfg.fallSpeed || 520;
      const vx = fallSpeed * Math.sin(rad) * dir;
      const vy = fallSpeed * Math.cos(rad);

      for (const stage of rainCfg.stages) {
        if (this.rainElapsedMs >= stage.fromMs) {
          this.rainSpawnAcc[stage.effect] += dt * stage.perSecond;
          while (this.rainSpawnAcc[stage.effect] >= 1) {
            this.rainSpawnAcc[stage.effect] -= 1;
            const sx = minX + Math.random() * (maxX - minX);
            const sy = baseSpawnY - Math.random() * 55;
            this.iceRainProjectiles.push({
              id: this.nextProjectileId++,
              effect: stage.effect,
              x: sx,
              y: sy,
              vx,
              vy,
              dir,
              hitBoss: false,
              hitHazardIds: [],
            });
          }
        }
      }
    }

    // 2. Update falling ice projectiles
    for (let i = this.iceRainProjectiles.length - 1; i >= 0; i--) {
      const proj = this.iceRainProjectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      const box = rainCfg.hitboxes[proj.effect];
      const w = box.width * scale;
      const h = box.height * scale;
      const hitLeft = proj.dir === 1 ? proj.x - (box.x + box.width) * scale : proj.x + box.x * scale;
      const hitTop = proj.y + box.y * scale;
      const hitRight = hitLeft + w;
      const hitBottom = hitTop + h;

      // Collide with Boss
      if (this.boss && this.boss.anim !== 'defeat' && !this.isBossInvulnerable(this.boss) && !proj.hitBoss) {
        const hurt = this.getBossHurtRect(this.boss);
        if (
          hitRight > hurt.left &&
          hitLeft < hurt.right &&
          hitBottom > hurt.top &&
          hitTop < hurt.bottom
        ) {
          proj.hitBoss = true;
          const iceDmg =
            (proj.effect === 'hujan_lebat' ? 34 : proj.effect === 'kelompok_kecil' ? 22 : 14) +
            this.getIceBonusDamage();
          this.boss.hp = Math.max(0, this.boss.hp - iceDmg);
          this.boss.hurtFlashTimer = 0.22;
          this.boss.chilledTimer = 4.5;
          this.score += 45;
          this.hitstopTimer = 0.02;
          this.triggerShake(0.14, 4);
          gameAudio.playIceShatter();
          this.spawnDustBurst(proj.x, proj.y, 14, '#bae6fd');

          if (this.boss.hp <= 0) {
            this.handleBossDefeated(this.boss, '#7dd3fc', 1000, 35);
          } else if (this.boss.kind === 'final_boss') {
            this.onFinalBossHitReaction(this.boss, false);
          } else if (
            this.boss.kind === 'stone_golem' &&
            (this.boss.anim === 'idle' || this.boss.anim === 'walk') &&
            this.boss.staggerCooldown <= 0
          ) {
            this.setBossAnim(this.boss, 'hurt');
            this.boss.staggerCooldown = 1.2;
          }
          this.emitHudSnapshot();
        }
      }

      // Collide with hazards
      for (let hIdx = this.level.hazards.length - 1; hIdx >= 0; hIdx--) {
        const h = this.level.hazards[hIdx];
        if (proj.hitHazardIds.includes(h.id)) continue;
        if (
          h.x >= hitLeft - h.radius &&
          h.x <= hitRight + h.radius &&
          h.y >= hitTop - h.radius &&
          h.y <= hitBottom + h.radius
        ) {
          proj.hitHazardIds.push(h.id);
          const iceDmg = (proj.effect === 'hujan_lebat' ? 34 : 22) + this.getIceBonusDamage();
          h.hp = Math.max(0, h.hp - iceDmg);
          if (h.hp <= 0) {
            this.level.hazards.splice(hIdx, 1);
            this.defeatedHazards++;
            this.score += 150;
            this.spawnDustBurst(h.x, h.y, 16, '#7dd3fc');
            gameAudio.playIceShatter();
          } else {
            h.hurtFlashTimer = 0.2;
            h.chilledTimer = 4.0;
            gameAudio.playArmorHit();
          }
          this.emitHudSnapshot();
        }
      }

      // Collide with ground surface
      if (proj.y >= arenaGroundY) {
        const impactY = arenaGroundY;
        this.iceRainGroundEffects.push({
          id: this.nextProjectileId++,
          effect: 'benturan_tanah',
          x: proj.x,
          y: impactY,
          dir: proj.dir,
          elapsedMs: 0,
          durationMs: rainCfg.onGroundHit.durationMs ?? 350,
          hitBoss: false,
          hitHazardIds: [],
        });
        this.spawnDustBurst(proj.x, impactY - 4, 12, '#bae6fd');
        gameAudio.playIceSlam();

        // 35% chance to leave duri_beku
        if (Math.random() < rainCfg.onGroundHit.leaves.chance) {
          this.iceRainGroundEffects.push({
            id: this.nextProjectileId++,
            effect: 'duri_beku',
            x: proj.x,
            y: impactY,
            dir: proj.dir,
            elapsedMs: 0,
            durationMs: rainCfg.onGroundHit.leaves.durationMs ?? 1800,
            hitBoss: false,
            hitHazardIds: [],
          });
          this.spawnDustBurst(proj.x, impactY - 8, 8, '#7dd3fc');
        }

        this.iceRainProjectiles.splice(i, 1);
      }
    }

    // 3. Update ground effects (benturan_tanah & duri_beku)
    const dtMs = dt * 1000;
    for (let i = this.iceRainGroundEffects.length - 1; i >= 0; i--) {
      const ef = this.iceRainGroundEffects[i];
      ef.elapsedMs += dtMs;

      const box = rainCfg.hitboxes[ef.effect];
      const w = box.width * scale;
      const h = box.height * scale;
      const hitLeft = ef.dir === 1 ? ef.x + box.x * scale : ef.x - (box.x + box.width) * scale;
      const hitTop = ef.y + box.y * scale;
      const hitRight = hitLeft + w;
      const hitBottom = hitTop + h;

      if (this.boss && this.boss.anim !== 'defeat' && !this.isBossInvulnerable(this.boss) && !ef.hitBoss) {
        const hurt = this.getBossHurtRect(this.boss);
        if (
          hitRight > hurt.left &&
          hitLeft < hurt.right &&
          hitBottom > hurt.top &&
          hitTop < hurt.bottom
        ) {
          ef.hitBoss = true;
          const dmg = (ef.effect === 'benturan_tanah' ? 18 : 12) + this.getIceBonusDamage();
          this.boss.hp = Math.max(0, this.boss.hp - dmg);
          this.boss.hurtFlashTimer = 0.18;
          this.boss.chilledTimer = 4.5;
          this.score += 25;
          gameAudio.playIceShatter();
          this.spawnDustBurst(ef.x, ef.y - 12, 10, '#bae6fd');
          if (this.boss.hp <= 0) {
            this.handleBossDefeated(this.boss, '#7dd3fc', 1000, 35);
          } else if (this.boss.kind === 'final_boss') {
            this.onFinalBossHitReaction(this.boss, false);
          }
          this.emitHudSnapshot();
        }
      }

      if (ef.elapsedMs >= ef.durationMs) {
        this.iceRainGroundEffects.splice(i, 1);
      }
    }
  }

  private updateAnimation(dt: number) {
    const animName = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;

    if (animName === 'hujanEs') {
      const rainCfg = this.sprites.iceRain.config;
      const totalFrames = this.sprites.iceRain.characterFrames.length || 1;
      if (this.debugOpts.manualMode && this.debugOpts.pausedAnim) {
        this.frameIndex = Math.max(0, Math.min(totalFrames - 1, this.debugOpts.manualFrameIndex));
        return;
      }

      this.iceRainElapsedMs += dt * 1000;
      const durMs = this.iceRainDurationsMs[this.iceRainFrame] ?? 240;

      if (this.iceRainElapsedMs >= durMs) {
        this.iceRainElapsedMs -= durMs;
        if (this.iceRainFrame < totalFrames - 1) {
          this.iceRainFrame++;
          this.frameIndex = this.iceRainFrame;
          this.applyIceRainFrameEvents(this.iceRainFrame);
        } else if (this.debugOpts.manualMode) {
          this.frameIndex = totalFrames - 1;
        } else {
          this.iceRainActive = false;
          if (this.trainingMode) {
            this.iceRainUsed = false;
          }
          this.startCameraZoom(1.0, 300);
          const nextAnim = (rainCfg.character.next as AnimationName | undefined) ?? 'idle';
          this.setAnimation(this.grounded ? nextAnim : 'lompat');
          this.emitHudSnapshot();
        }
      }
      return;
    }

    if (animName === 'seranganEs') {
      const iceCfg = this.sprites.iceAttack.config;
      const totalFrames = this.sprites.iceAttack.characterFrames.length || 1;
      if (this.debugOpts.manualMode && this.debugOpts.pausedAnim) {
        this.frameIndex = Math.max(0, Math.min(totalFrames - 1, this.debugOpts.manualFrameIndex));
        return;
      }

      this.iceAttackElapsedMs += dt * 1000;
      const durMs = this.iceAttackDurationsMs[this.iceAttackFrame] ?? 180;

      if (this.iceAttackElapsedMs >= durMs) {
        this.iceAttackElapsedMs -= durMs;
        if (this.iceAttackFrame < totalFrames - 1) {
          this.iceAttackFrame++;
          this.frameIndex = this.iceAttackFrame;
          this.applyIceAttackFrameEvents(this.iceAttackFrame);
        } else if (this.debugOpts.manualMode) {
          this.frameIndex = totalFrames - 1;
        } else {
          this.iceAttackActive = false;
          const nextAnim = (iceCfg.character.next as AnimationName | undefined) ?? 'idle';
          this.setAnimation(this.grounded ? nextAnim : 'lompat');
          this.emitHudSnapshot();
        }
      }
      return;
    }

    if (animName === 'finalAttack') {
      const faCfg = this.sprites.finalAttack.config;
      const totalFrames = this.sprites.finalAttack.frames.length || 1;
      if (this.debugOpts.manualMode && this.debugOpts.pausedAnim) {
        this.frameIndex = Math.max(0, Math.min(totalFrames - 1, this.debugOpts.manualFrameIndex));
        return;
      }

      this.finalAttackElapsedMs += dt * 1000;
      const durMs = this.finalAttackDurationsMs[this.finalAttackFrame] ?? 240;

      if (this.finalAttackElapsedMs >= durMs) {
        this.finalAttackElapsedMs -= durMs;
        if (this.finalAttackFrame < totalFrames - 1) {
          this.finalAttackFrame++;
          this.frameIndex = this.finalAttackFrame;
          this.applyFinalAttackFrameEvents(this.finalAttackFrame);
        } else if (this.debugOpts.manualMode) {
          this.frameIndex = totalFrames - 1;
        } else {
          this.finalAttackActive = false;
          if (this.trainingMode) {
            this.finalAttackUsed = false;
          }
          this.finalAttackHitboxActive = false;
          this.finalAttackHitBox = null;
          this.finalAttackExtendToEdge = false;
          this.startCameraZoom(1.0, 300);
          const nextAnim = (faCfg.animation.next as AnimationName | undefined) ?? 'idle';
          this.setAnimation(this.grounded ? nextAnim : 'lompat');
          this.emitHudSnapshot();
        }
      }
      return;
    }

    if (animName === 'serangan') {
      const sDef = this.sprites.attack.config.serangan;
      if (this.debugOpts.manualMode && this.debugOpts.pausedAnim) {
        this.frameIndex = Math.max(0, Math.min(sDef.frames.length - 1, this.debugOpts.manualFrameIndex));
        return;
      }

      this.attackFrameElapsedMs += dt * 1000;
      const frameCfg = sDef.frames[this.frameIndex];
      const durMs = frameCfg?.durasiMs ?? 120;

      if (this.frameIndex === sDef.tembak.diFrame && !this.attackShotFired) {
        this.attackShotFired = true;
        this.spawnFireballFromPlayer();
      }

      if (this.attackFrameElapsedMs >= durMs) {
        this.attackFrameElapsedMs -= durMs;
        if (this.frameIndex < sDef.frames.length - 1) {
          this.frameIndex++;
          if (this.frameIndex === sDef.tembak.diFrame && !this.attackShotFired) {
            this.attackShotFired = true;
            this.spawnFireballFromPlayer();
          }
        } else if (this.debugOpts.manualMode) {
          // Hold last frame in manual debug mode until user replays or switches
          this.frameIndex = sDef.frames.length - 1;
        } else {
          // Finished attack -> smoothly return to active movement state
          this.attacking = false;
          const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
          const returnAnim: AnimationName = !this.grounded
            ? 'lompat'
            : this.crouching
              ? moveDir !== 0
                ? 'jongkokJalan'
                : 'jongkok'
              : Math.abs(this.vx) > 16
                ? 'jalan'
                : 'idle';
          this.setAnimation(returnAnim);
        }
      }
      return;
    }

    if (animName === 'jongkokJalan') {
      const cwAnim = this.sprites.crouchWalk.config.animasi.jongkokJalan;
      const totalFrames = this.sprites.crouchWalk.frames.length || 1;

      if (this.debugOpts.manualMode && this.debugOpts.pausedAnim) {
        this.frameIndex = Math.max(0, Math.min(totalFrames - 1, this.debugOpts.manualFrameIndex));
        return;
      }

      this.animTimer += dt;
      const frameDur = 1 / cwAnim.fps;
      const total = Math.floor(this.animTimer / frameDur);
      this.frameIndex = cwAnim.loop ? total % totalFrames : Math.min(totalFrames - 1, total);

      if (this.gameState === 'PLAYING' && this.grounded && !this.debugOpts.manualMode) {
        if ((this.frameIndex === 1 || this.frameIndex === 3) && this.frameIndex !== this.lastStepFrame) {
          this.lastStepFrame = this.frameIndex;
          gameAudio.playStep();
          this.spawnDustBurst(this.px, this.py, 2, '#99db6e');
        }
      }
      return;
    }

    const def = this.sprites.config.animations[animName];

    if (this.debugOpts.manualMode && this.debugOpts.pausedAnim) {
      this.frameIndex = Math.max(0, Math.min(def.frames - 1, this.debugOpts.manualFrameIndex));
      return;
    }

    this.animTimer += dt;
    const frameDur = 1 / def.fps;

    if (def.loop) {
      const total = Math.floor(this.animTimer / frameDur);
      this.frameIndex = total % def.frames;
    } else {
      const total = Math.floor(this.animTimer / frameDur);
      this.frameIndex = Math.min(def.frames - 1, total);
    }

    // Subtle footstep particles & soft step sound on walking frames
    if (this.gameState === 'PLAYING' && animName === 'jalan' && this.grounded && !this.debugOpts.manualMode) {
      if ((this.frameIndex === 1 || this.frameIndex === 4) && this.frameIndex !== this.lastStepFrame) {
        this.lastStepFrame = this.frameIndex;
        gameAudio.playStep();
        this.spawnDustBurst(this.px, this.py, 2, '#99db6e');
      }
    }
  }

  private updateHazards(dt: number) {
    const canAttack = this.gameState === 'PLAYING' && !this.debugOpts.manualMode;

    for (const h of this.level.hazards) {
      if ((h.hurtFlashTimer ?? 0) > 0) {
        h.hurtFlashTimer = Math.max(0, (h.hurtFlashTimer ?? 0) - dt);
      }
      if ((h.chilledTimer ?? 0) > 0) {
        h.chilledTimer = Math.max(0, (h.chilledTimer ?? 0) - dt);
      }

      const isAttacker =
        h.kind === 'ember_imp' || h.kind === 'iron_guardian' || h.kind === 'frost_knight';
      let isWindingUp = false;

      if (canAttack && isAttacker) {
        if (h.attackCooldown === undefined) {
          h.attackCooldown = 1.1 + Math.random() * 1.4;
        }
        if ((h.attackWindup ?? 0) > 0) {
          isWindingUp = true;
          h.attackWindup = Math.max(0, (h.attackWindup ?? 0) - dt);
          if (h.attackWindup <= 0) {
            this.fireEnemyAttack(h);
            h.attackCooldown =
              h.kind === 'ember_imp'
                ? 2.3 + Math.random() * 0.9
                : h.kind === 'iron_guardian'
                  ? 2.7 + Math.random() * 0.9
                  : 2.9 + Math.random() * 0.9;
          }
        } else {
          h.attackCooldown = Math.max(0, (h.attackCooldown ?? 0) - dt);
          if (h.attackCooldown <= 0) {
            const dx = this.px - h.x;
            const dy = this.py - 54 - h.y;
            const maxRangeX = h.kind === 'frost_knight' ? 460 : h.kind === 'iron_guardian' ? 430 : 410;
            const maxRangeY = h.kind === 'iron_guardian' ? 190 : 165;
            const onScreen = h.x >= this.camX - 40 && h.x <= this.camX + this.viewW + 40;
            if (onScreen && Math.abs(dx) >= 48 && Math.abs(dx) <= maxRangeX && Math.abs(dy) <= maxRangeY) {
              h.attackAimDir = dx >= 0 ? 1 : -1;
              h.attackWindup =
                h.kind === 'ember_imp' ? 0.36 : h.kind === 'iron_guardian' ? 0.5 : 0.56;
              isWindingUp = true;
            }
          }
        }
      }

      if (isWindingUp) continue;

      const chillSlow = (h.chilledTimer ?? 0) > 0 ? 0.62 : 1;
      const prevX = h.x;
      h.x += h.vx * chillSlow * dt;

      const halfW = h.radius + 2;
      const halfH = h.radius + 6;

      // Prevent enemies from clipping through stairs, walls, arches, or adjacent platforms
      for (const p of this.level.platforms) {
        if (h.y + halfH <= p.y + 2 || h.y - halfH >= p.y + p.h - 2) {
          continue;
        }

        if (h.x + halfW > p.x && h.x - halfW < p.x + p.w) {
          if (prevX <= p.x) {
            h.x = p.x - halfW;
            h.vx = -Math.abs(h.vx);
          } else if (prevX >= p.x + p.w) {
            h.x = p.x + p.w + halfW;
            h.vx = Math.abs(h.vx);
          } else {
            const distLeft = Math.abs(h.x - (p.x - halfW));
            const distRight = Math.abs(p.x + p.w + halfW - h.x);
            if (distLeft <= distRight) {
              h.x = p.x - halfW;
              h.vx = -Math.abs(h.vx);
            } else {
              h.x = p.x + p.w + halfW;
              h.vx = Math.abs(h.vx);
            }
          }
        }
      }

      if (h.x <= h.minX) {
        h.x = h.minX;
        h.vx = Math.abs(h.vx);
      } else if (h.x >= h.maxX) {
        h.x = h.maxX;
        h.vx = -Math.abs(h.vx);
      }
    }
  }

  private spawnManaOrb(x: number, y: number, energyAmount: number) {
    this.manaOrbs.push({
      id: this.nextProjectileId++,
      x,
      y,
      vx: (Math.random() - 0.5) * 70,
      vy: -210,
      energyAmount,
      age: 0,
    });
  }

  private updateManaOrbs(dt: number) {
    if (this.gameState !== 'PLAYING' || this.manaOrbs.length === 0) return;

    const pCenterY = this.py - (this.crouching ? CROUCH_H * 0.5 : STAND_H * 0.5);
    for (let i = this.manaOrbs.length - 1; i >= 0; i--) {
      const orb = this.manaOrbs[i];
      orb.age += dt;
      orb.vy = Math.min(480, orb.vy + 720 * dt);
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      orb.vx *= Math.max(0, 1 - 3 * dt);

      // Gentle magnet pull when player approaches
      const dx = this.px - orb.x;
      const dy = pCenterY - orb.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < 92 * 92 && distSq > 4) {
        const dist = Math.sqrt(distSq);
        orb.x += (dx / dist) * 210 * dt;
        orb.y += (dy / dist) * 210 * dt;
      }

      // Land gently on platforms
      for (const p of this.level.platforms) {
        if (orb.x >= p.x && orb.x <= p.x + p.w && orb.vy >= 0 && orb.y + 10 >= p.y && orb.y - 12 <= p.y) {
          orb.y = p.y - 12;
          orb.vy = 0;
          break;
        }
      }

      // Collect orb
      if (distSq <= 30 * 30) {
        const gained = Math.round(orb.energyAmount * this.getManaGainMultiplier());
        this.energy = Math.min(this.maxEnergy, this.energy + gained);
        this.score += 75;
        gameAudio.playCollect(true);
        this.spawnDustBurst(orb.x, orb.y, 12, '#67e8f9');
        this.manaOrbs.splice(i, 1);
        this.emitHudSnapshot();
        continue;
      }

      if (orb.age > 16 || orb.y > LOGICAL_HEIGHT + 90) {
        this.manaOrbs.splice(i, 1);
      }
    }
  }

  private updateWorldInteractions(dt: number) {
    this.updateHazards(dt);

    const activeW = this.crouching ? CROUCH_W : STAND_W;
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const boxLeft = this.px - activeW / 2;
    const boxRight = this.px + activeW / 2;
    const boxTop = this.py - activeH;
    const boxBottom = this.py;

    // Collectibles (AABB vs circle)
    for (const c of this.level.collectibles) {
      if (c.collected) continue;
      const closestX = Math.max(boxLeft, Math.min(c.x, boxRight));
      const closestY = Math.max(boxTop, Math.min(c.y, boxBottom));
      const dx = c.x - closestX;
      const dy = c.y - closestY;
      if (dx * dx + dy * dy <= 22 * 22) {
        c.collected = true;
        this.score += c.kind === 'rune' ? 150 : 50;
        const energyGain = Math.round(
          (c.kind === 'rune' ? 15 : 8) * this.getManaGainMultiplier(),
        );
        this.energy = Math.min(this.maxEnergy, this.energy + energyGain);
        gameAudio.playCollect(c.kind === 'rune');
        this.spawnDustBurst(c.x, c.y, 12, c.kind === 'rune' ? '#ffd95e' : '#5cd0ff');
        this.emitHudSnapshot();
      }
    }

    // Checkpoints
    this.level.checkpoints.forEach((cp, idx) => {
      if (!cp.activated && Math.abs(this.px - cp.x) < 42 && Math.abs(this.py - cp.y) < 64) {
        cp.activated = true;
        this.spawnX = cp.x;
        this.spawnY = cp.y;
        this.checkpointIndex = idx + 1;
        gameAudio.playCheckpoint();
        this.spawnDustBurst(cp.x, cp.y - 45, 16, '#82f2ff');
        this.emitHudSnapshot();
      }
    });

    // Hazards (AABB vs circle against full player hitbox)
    if (this.invulnTimer <= 0) {
      for (const h of this.level.hazards) {
        const hoverY = h.y + Math.sin(this.simTime * 4 + h.phase) * 4;
        const closestX = Math.max(boxLeft, Math.min(h.x, boxRight));
        const closestY = Math.max(boxTop, Math.min(hoverY, boxBottom));
        const dx = h.x - closestX;
        const dy = hoverY - closestY;
        if (dx * dx + dy * dy <= h.radius * h.radius) {
          const contactDmg = h.maxHp >= 30 ? 30 : 25;
          this.applyDamage(contactDmg, false, Math.sign(this.px - h.x) || -1);
          break;
        }
      }
    }

    // Finish Sanctuary Portal (regular levels only; boss levels complete upon Golem defeat animation)
    if (
      !this.level.isBossLevel &&
      Math.abs(this.px - this.level.goalX) < 52 &&
      Math.abs(this.py - this.level.goalY) < 76
    ) {
      this.spawnDustBurst(this.level.goalX, this.level.goalY - 60, 28, '#ffd95e');
      this.triggerFinishOverlay();
    }
  }

  private getScaledBossBox(
    originX: number,
    originY: number,
    dir: 1 | -1,
    box: GolemBox,
  ) {
    const width = box.width * GOLEM_SCALE;
    const height = box.height * GOLEM_SCALE;
    const left =
      dir === 1
        ? originX + box.x * GOLEM_SCALE
        : originX - (box.x + box.width) * GOLEM_SCALE;
    const top = originY + box.y * GOLEM_SCALE;
    return {
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
    };
  }

  public getFinalBossPortraitCanvas(): HTMLCanvasElement | null {
    return this.sprites.finalBoss?.portraitCanvas ?? null;
  }

  private getFinalBossScale(): number {
    return this.sprites.finalBoss?.config.meta.suggestedScale ?? 1.7;
  }

  private getFinalBossWorldBox(
    boss: BossState,
    box: { x: number; y: number; width: number; height: number },
  ) {
    const scale = this.getFinalBossScale();
    const localLeft = boss.facing === 'right' ? box.x : -(box.x + box.width);
    const width = box.width * scale;
    const height = box.height * scale;
    const left = boss.x + localLeft * scale;
    const top = boss.y + box.y * scale;
    return {
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
    };
  }

  private getFinalBossCurrentFrameIndex(boss: BossState): number {
    const fb = this.sprites.finalBoss;
    if (!fb) return 0;
    const anim: FinalBossAnimName = boss.finalAnim ?? 'idle';
    const seqDef = fb.config.character.sequences[anim] ?? fb.config.character.sequences.idle;
    const seqIdx = Math.min(seqDef.sequence.length - 1, Math.max(0, boss.finalSeqIndex ?? 0));
    return seqDef.sequence[seqIdx]?.frame ?? 0;
  }

  private isBossInvulnerable(boss: BossState): boolean {
    if (boss.anim === 'defeat') return true;
    if (boss.kind !== 'final_boss') return false;
    const fb = this.sprites.finalBoss;
    if (!fb) return false;
    const anim: FinalBossAnimName = boss.finalAnim ?? 'idle';
    const seqDef = fb.config.character.sequences[anim];
    return Boolean(seqDef?.invulnerable);
  }

  private setFinalBossAnim(boss: BossState, nextAnim: FinalBossAnimName) {
    boss.finalAnim = nextAnim;
    boss.finalSeqIndex = 0;
    boss.finalSeqElapsedMs = 0;
    boss.finalEventsFired = new Set();
    if (nextAnim === 'defeat') {
      boss.anim = 'defeat';
    } else if (nextAnim === 'advance') {
      boss.anim = 'walk';
    } else if (nextAnim === 'stagger') {
      boss.anim = 'hurt';
    } else if (nextAnim === 'scythe' || nextAnim === 'special' || nextAnim === 'phase2') {
      boss.anim = 'ground_slam';
    } else {
      boss.anim = 'idle';
    }
  }

  private onFinalBossHitReaction(boss: BossState, heavyHit: boolean) {
    if (boss.kind !== 'final_boss' || boss.anim === 'defeat') return;
    const hpRatio = boss.hp / Math.max(1, boss.maxHp);
    if (!boss.finalPhase2Done && hpRatio <= 0.5) {
      boss.finalPhase = 2;
      boss.finalPhase2Done = true;
      boss.vx = 0;
      this.bossProjectiles = [];
      this.setFinalBossAnim(boss, 'phase2');
      this.spawnDustBurst(boss.x, boss.y - 120, 32, '#c084fc');
      this.spawnDustBurst(boss.x, boss.y - 120, 20, '#38bdf8');
      this.startCameraZoom(1.3, 400);
      this.triggerShake(0.5, 10);
      gameAudio.playArchmageCast('rain');
      if (!this.trainingMode) {
        this.callbacks.onFinalBossPhase2?.();
      }
      return;
    }
    const cfg = this.sprites.finalBoss?.config;
    const canStagger =
      heavyHit &&
      cfg?.phasesConfig.stagger.interruptsAttack &&
      boss.staggerCooldown <= 0 &&
      boss.finalAnim !== 'phase2' &&
      boss.finalAnim !== 'teleport' &&
      boss.finalAnim !== 'defeat';
    if (canStagger) {
      boss.staggerCooldown = 3.2;
      this.setFinalBossAnim(boss, 'stagger');
      this.triggerShake(0.15, 5);
    }
  }

  private getBossHurtRect(boss: BossState) {
    if (boss.kind === 'final_boss') {
      const fb = this.sprites.finalBoss;
      if (fb) {
        const frameIdx = this.getFinalBossCurrentFrameIndex(boss);
        const frameDef = fb.config.characterFrames[frameIdx];
        if (frameDef?.bbox) {
          return this.getFinalBossWorldBox(boss, frameDef.bbox);
        }
      }
      return {
        left: boss.x - 110,
        top: boss.y - 260,
        right: boss.x + 110,
        bottom: boss.y,
        width: 220,
        height: 260,
      };
    }
    if (boss.kind === 'bolt') {
      const boltAssets = this.sprites.bolt;
      if (boltAssets) {
        const frameIdx = this.resolveBoltCharacterFrameIndex(
          boss.boltAnim ?? 'idle',
          boss.boltFramePos ?? 0,
        );
        const fDef = boltAssets.config.characterFrames[frameIdx];
        if (fDef) {
          return this.getBoltWorldBox(boss.x, boss.y, boss.facing, fDef.bbox);
        }
      }
      return {
        left: boss.x - 28,
        top: boss.y - 118,
        right: boss.x + 28,
        bottom: boss.y,
        width: 56,
        height: 118,
      };
    }
    if (boss.kind === 'ember_wyvern') {
      return {
        left: boss.x - 46,
        top: boss.y - 104,
        right: boss.x + 48,
        bottom: boss.y - 6,
        width: 94,
        height: 98,
      };
    }
    if (boss.kind === 'storm_colossus') {
      return {
        left: boss.x - 44,
        top: boss.y - 118,
        right: boss.x + 44,
        bottom: boss.y - 2,
        width: 88,
        height: 116,
      };
    }
    if (boss.kind === 'crystal_archmage' || boss.kind === 'shadow_reaper') {
      return {
        left: boss.x - 36,
        top: boss.y - 116,
        right: boss.x + 36,
        bottom: boss.y,
        width: 72,
        height: 116,
      };
    }
    const bossDir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
    return this.getScaledBossBox(boss.x, boss.y, bossDir, this.sprites.golem.config.hurtbox);
  }

  private handleBossDefeated(
    boss: BossState,
    burstColor: string,
    bonusScore = 500,
    bonusEnergy = 25,
  ) {
    this.setBossAnim(boss, 'defeat');
    boss.vx = 0;
    boss.castKind = null;
    this.bossProjectiles = [];
    this.skyWarnings = [];
    if (!this.trainingMode) {
      this.defeatedHazards++;
      this.score += bonusScore;
      this.energy = Math.min(
        this.maxEnergy,
        this.energy + Math.round(bonusEnergy * this.getManaGainMultiplier()),
      );
    }
    if (boss.kind === 'final_boss') {
      this.setFinalBossAnim(boss, 'defeat');
      boss.defeatHoldTimer = 0;
      boss.defeatFinished = false;
      boss.finalActiveEffects = [];
      this.startCameraZoom(1.0, 500);
      this.triggerShake(0.45, 9);
      this.spawnDustBurst(boss.x, boss.y - 120, 34, '#c084fc');
      this.spawnDustBurst(boss.x, boss.y - 120, 22, '#67e8f9');
      gameAudio.playComboShatter();
      if (!this.trainingMode) {
        this.score += 1500;
        gameAudio.setBgmMode('silent');
      }
      return;
    }
    if (boss.kind === 'bolt') {
      this.setBoltBossAnim(boss, 'defeat');
      boss.boltVy = 0;
      boss.boltDefeatDialogueSent = false;
      this.triggerShake(0.28, 6);
      this.spawnDustBurst(boss.x, boss.y - 60, 24, '#facc15');
      this.spawnDustBurst(boss.x, boss.y - 60, 14, '#fef9c3');
      gameAudio.playComboShatter();
      if (!this.trainingMode) {
        this.boltBefriended = true;
        this.callbacks.onBoltDefeated?.();
        gameAudio.setBgmMode('silent');
      }
      return;
    }
    this.triggerShake(0.36, 8);
    if (boss.kind !== 'stone_golem') {
      this.spawnExplosion(boss.x, boss.y - 62, 1);
      if (boss.kind === 'crystal_archmage') {
        this.spawnCrystalShatterBurst(boss.x, boss.y - 62, 24);
      } else {
        const col =
          boss.kind === 'ember_wyvern'
            ? '#f97316'
            : boss.kind === 'storm_colossus'
              ? '#facc15'
              : '#c084fc';
        this.spawnDustBurst(boss.x, boss.y - 62, 28, col);
      }
      gameAudio.playComboShatter();
    } else {
      this.spawnDustBurst(boss.x, boss.y - 60 * GOLEM_SCALE, 26, burstColor);
    }
    if (!this.trainingMode) {
      gameAudio.setBgmMode('silent');
    }
  }

  private setBossAnim(boss: BossState, nextAnim: BossAnimName) {
    boss.anim = nextAnim;
    boss.framePos = 0;
    boss.frameElapsedMs = 0;
    boss.stateTimer = 0;
    boss.slamHitApplied = false;
    boss.slamShakeFired = false;
    boss.projectileFired = false;
    if (nextAnim === 'idle') {
      boss.idleDuration = 0.25 + Math.random() * 0.25;
      boss.castKind = null;
    } else if (nextAnim === 'walk') {
      boss.walkDuration = 1.25 + Math.random() * 0.85;
      boss.castKind = null;
    }
  }

  private updateBoss(dt: number) {
    const boss = this.boss;
    if (!boss || this.gameState !== 'PLAYING') return;

    if (boss.hurtFlashTimer > 0) {
      boss.hurtFlashTimer = Math.max(0, boss.hurtFlashTimer - dt);
    }
    if (boss.chilledTimer > 0) {
      boss.chilledTimer = Math.max(0, boss.chilledTimer - dt);
    }
    if (boss.teleportFlash > 0) {
      boss.teleportFlash = Math.max(0, boss.teleportFlash - dt);
    }

    if (boss.kind === 'final_boss') {
      this.updateFinalBoss(dt, boss);
      return;
    }
    if (boss.kind === 'bolt') {
      this.updateBoltBoss(dt, boss);
      return;
    }
    if (boss.kind === 'crystal_archmage') {
      this.updateArchmageBoss(dt, boss);
      return;
    }
    if (boss.kind === 'ember_wyvern') {
      this.updateEmberWyvernBoss(dt, boss);
      return;
    }
    if (boss.kind === 'storm_colossus') {
      this.updateStormColossusBoss(dt, boss);
      return;
    }
    if (boss.kind === 'shadow_reaper') {
      this.updateShadowReaperBoss(dt, boss);
      return;
    }

    const cfg = this.sprites.golem.config;
    const animDef = cfg.animations[boss.anim];
    const bossTier = Math.max(1, Math.floor(this.loopCount / 5));

    if ((boss.anim === 'idle' || boss.anim === 'walk') && boss.attackCooldown > 0) {
      boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
    }
    if (boss.staggerCooldown > 0) {
      boss.staggerCooldown = Math.max(0, boss.staggerCooldown - dt);
    }
    boss.stateTimer += dt;

    // Defeat sequence (holdLastFrame -> complete level right after defeat ends)
    if (boss.anim === 'defeat') {
      const frameDurMs = 1000 / animDef.fps;
      if (boss.framePos < animDef.frames.length - 1) {
        boss.frameElapsedMs += dt * 1000;
        if (boss.frameElapsedMs >= frameDurMs) {
          boss.frameElapsedMs -= frameDurMs;
          boss.framePos++;
          this.spawnDustBurst(boss.x, boss.y - 24, 6, '#94a3b8');
        }
      } else {
        boss.defeatHoldTimer += dt;
        if (
          boss.defeatHoldTimer >= 0.65 &&
          !this.finalAttackActive &&
          !this.iceRainActive &&
          !this.iceAttackActive &&
          !boss.defeatFinished
        ) {
          boss.defeatFinished = true;
          if (this.trainingMode) {
            boss.hp = boss.maxHp;
            boss.hurtFlashTimer = 0;
            boss.chilledTimer = 0;
            boss.defeatHoldTimer = 0;
            boss.defeatFinished = false;
            this.setBossAnim(boss, 'idle');
            this.spawnDustBurst(boss.x, boss.y - 60, 22, '#7dd3fc');
            this.emitHudSnapshot();
          } else {
            this.spawnDustBurst(boss.x, boss.y - 40, 26, '#ffd95e');
            this.triggerFinishOverlay();
          }
        }
      }
      return;
    }

    // Passive Training Dummy: faces player, reacts to hurt/chill, never attacks
    if (this.trainingMode) {
      boss.facing = this.px >= boss.x ? 'right' : 'left';
      boss.vx = 0;
      const frameDurMs = 1000 / Math.max(1, animDef.fps);
      boss.frameElapsedMs += dt * 1000;
      if (boss.frameElapsedMs >= frameDurMs) {
        boss.frameElapsedMs -= frameDurMs;
        if (boss.anim === 'hurt') {
          if (boss.framePos < animDef.frames.length - 1) {
            boss.framePos++;
          } else {
            this.setBossAnim(boss, 'idle');
          }
        } else {
          boss.framePos = (boss.framePos + 1) % animDef.frames.length;
        }
      }
      return;
    }

    const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
    const activeW = this.crouching ? CROUCH_W : STAND_W;
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const pLeft = this.px - activeW / 2;
    const pRight = this.px + activeW / 2;
    const pTop = this.py - activeH;
    const pBottom = this.py;

    // Process frame events (cameraShake, hitbox, spawnProjectile)
    if (animDef.events) {
      for (const ev of animDef.events) {
        if (ev.type === 'cameraShake' && boss.framePos === ev.frame && !boss.slamShakeFired) {
          boss.slamShakeFired = true;
          this.triggerShake((ev.durationMs ?? 250) / 1000, 8);
          gameAudio.playLand();
          this.spawnDustBurst(boss.x + dir * 24 * GOLEM_SCALE, boss.y, 18, '#d6ccb5');
        } else if (
          ev.type === 'hitbox' &&
          ev.box &&
          (ev.activeFrames ? ev.activeFrames.includes(boss.framePos) : boss.framePos === ev.frame) &&
          !boss.slamHitApplied
        ) {
          const slamRect = this.getScaledBossBox(boss.x, boss.y, dir, ev.box);
          if (
            pRight > slamRect.left &&
            pLeft < slamRect.right &&
            pBottom > slamRect.top &&
            pTop < slamRect.bottom &&
            this.invulnTimer <= 0
          ) {
            boss.slamHitApplied = true;
            this.applyDamage(25, false, Math.sign(this.px - boss.x) || dir);
          }
        } else if (
          ev.type === 'spawnProjectile' &&
          boss.framePos === ev.frame &&
          !boss.projectileFired &&
          ev.projectile &&
          ev.offset
        ) {
          boss.projectileFired = true;
          const pCfg = cfg.projectiles[ev.projectile];
          const spawnX = boss.x + dir * ev.offset.x * GOLEM_SCALE;
          const spawnY = boss.y + ev.offset.y * GOLEM_SCALE;
          let vx = dir * pCfg.speed * GOLEM_SCALE;
          let vy = (pCfg.launchVelocityY ?? 0) * GOLEM_SCALE;
          const gravity = pCfg.gravity * GOLEM_SCALE;

          if (ev.projectile === 'boulder' && gravity > 0) {
            const targetHigher = boss.y - this.py > 60;
            vy = targetHigher ? -345 : -295;
            const targetY = this.py - (this.crouching ? CROUCH_H * 0.5 : STAND_H * 0.5);
            const dy = Math.max(-90, targetY - spawnY);
            const disc = Math.max(0, vy * vy + 2 * gravity * dy);
            const tFlight = Math.max(0.5, Math.min(1.35, (-vy + Math.sqrt(disc)) / gravity));
            const targetDist = Math.max(110, Math.abs(this.px - spawnX));
            vx = dir * Math.max(210, Math.min(520, targetDist / tFlight));
          }

          this.bossProjectiles.push({
            id: this.nextProjectileId++,
            kind: ev.projectile,
            x: spawnX,
            y: spawnY,
            vx,
            vy,
            gravity,
            dir,
          });
          if (ev.projectile === 'laser') {
            gameAudio.playFireball();
            this.spawnDustBurst(spawnX, spawnY, 10, '#67e8f9');
          } else {
            gameAudio.playJump();
            this.spawnDustBurst(spawnX, spawnY, 10, '#cbd5e1');
          }
        }
      }
    }

    // Advance boss animation clock
    const frameDurMs = animDef.durationsMs?.[boss.framePos] ?? 1000 / animDef.fps;
    boss.frameElapsedMs += dt * 1000;
    if (boss.frameElapsedMs >= frameDurMs) {
      boss.frameElapsedMs -= frameDurMs;
      if (boss.framePos < animDef.frames.length - 1) {
        boss.framePos++;
        if (boss.anim === 'walk' && (boss.framePos === 1 || boss.framePos === 3)) {
          this.spawnDustBurst(boss.x, boss.y - 2, 5, '#b8b09c');
        }
      } else if (animDef.loop) {
        boss.framePos = 0;
      } else {
        const nextAnim = (animDef.next as BossAnimName | undefined) ?? 'idle';
        this.setBossAnim(boss, nextAnim);
        return;
      }
    }

    // Active Chase & Attack Selection AI while in idle/walk
    if (boss.anim === 'idle' || boss.anim === 'walk') {
      if (this.px < boss.x - 8) {
        boss.facing = 'left';
      } else if (this.px > boss.x + 8) {
        boss.facing = 'right';
      }

      const distToPlayer = Math.abs(this.px - boss.x);
      const arenaMin = Math.min(85, this.level.arenaMinX ?? 85);
      const arenaMax = Math.max(this.level.worldWidth - 85, this.level.arenaMaxX ?? this.level.worldWidth - 85);

      const playerElevated = this.py < boss.y - 75;

      if (boss.anim === 'idle') {
        boss.vx = 0;
        if (boss.stateTimer >= boss.idleDuration) {
          if (distToPlayer <= 155 && !playerElevated && boss.attackCooldown <= 0) {
            const chosenAttack: BossAnimName = Math.random() < 0.78 ? 'ground_slam' : 'laser_beam';
            this.setBossAnim(boss, chosenAttack);
            boss.attackCooldown = Math.max(1.0, 1.65 - (bossTier - 1) * 0.12);
            return;
          }

          // Always walk & chase the player across the arena instead of standing still
          this.setBossAnim(boss, 'walk');
        }
      } else {
        // Walk: relentlessly chase player across the arena
        const chillMult = boss.chilledTimer > 0 ? 0.68 : 1;
        const baseChaseSpeed = (118 + (bossTier - 1) * 14) * GOLEM_SCALE * 0.65 * chillMult;
        const moveSign: 1 | -1 = this.px >= boss.x ? 1 : -1;
        if (distToPlayer > 280) {
          boss.vx = moveSign * baseChaseSpeed * 1.15;
        } else if (distToPlayer > 72) {
          boss.vx = moveSign * baseChaseSpeed;
        } else {
          boss.vx = 0;
        }

        boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + boss.vx * dt));

        // Unleash Ground Slam when close on the floor
        if (distToPlayer <= 145 && !playerElevated && boss.attackCooldown <= 0) {
          this.setBossAnim(boss, Math.random() < 0.78 ? 'ground_slam' : 'laser_beam');
          boss.attackCooldown = Math.max(1.0, 1.65 - (bossTier - 1) * 0.12);
          return;
        }

        // After walking and chasing for at least 1.0s, throw Boulder or fire Laser if at range or player is elevated
        if (
          boss.attackCooldown <= 0 &&
          (distToPlayer >= 195 || playerElevated) &&
          boss.stateTimer >= 1.0
        ) {
          const rangedAttack: BossAnimName = Math.random() < 0.6 ? 'boulder_toss' : 'laser_beam';
          this.setBossAnim(boss, rangedAttack);
          boss.attackCooldown = Math.max(1.15, 1.85 - (bossTier - 1) * 0.14);
          return;
        }

        if (boss.stateTimer >= boss.walkDuration) {
          if (distToPlayer > 165) {
            boss.stateTimer = 0;
            boss.walkDuration = 0.9 + Math.random() * 0.5;
          } else {
            this.setBossAnim(boss, 'idle');
          }
        }
      }
    }

    // Body contact damage with Golem inner hurtbox
    if (this.invulnTimer <= 0 && boss.anim !== 'hurt') {
      const currDir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
      const bodyRect = this.getScaledBossBox(boss.x, boss.y, currDir, cfg.hurtbox);
      const padX = 12;
      if (
        pRight > bodyRect.left + padX &&
        pLeft < bodyRect.right - padX &&
        pBottom > bodyRect.top + 10 &&
        pTop < bodyRect.bottom
      ) {
        this.applyDamage(20, false, Math.sign(this.px - boss.x) || -1);
      }
    }
  }

  private updateArchmageBoss(dt: number, boss: BossState) {
    const bossTier = Math.max(1, Math.floor(this.loopCount / 5));
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const arenaMin = Math.max(150, this.level.arenaMinX ?? 180);
    const arenaMax = Math.min(this.level.worldWidth - 150, this.level.arenaMaxX ?? this.level.worldWidth - 150);

    boss.stateTimer += dt;

    if (boss.anim === 'defeat') {
      const prevTimer = boss.defeatHoldTimer;
      boss.defeatHoldTimer += dt;

      if (boss.defeatHoldTimer < 0.85) {
        boss.y = Math.min(groundY - 22, boss.y + 38 * dt);
        const stageTimes = [0.18, 0.36, 0.54, 0.7];
        const offsets: [number, number][] = [
          [-22, -88],
          [24, -52],
          [-18, -38],
          [14, -98],
        ];
        stageTimes.forEach((st, idx) => {
          if (prevTimer < st && boss.defeatHoldTimer >= st) {
            const [ox, oy] = offsets[idx];
            this.spawnExplosion(boss.x + ox, boss.y + oy, idx % 2 === 0 ? 1 : -1);
            this.spawnCrystalShatterBurst(boss.x + ox, boss.y + oy, 14);
            this.triggerShake(0.18, 6);
            if (idx % 2 === 1) {
              gameAudio.playIceShatter();
            }
          }
        });
      }

      if (prevTimer < 0.85 && boss.defeatHoldTimer >= 0.85) {
        // Grand finale shatter explosion!
        this.spawnExplosion(boss.x, boss.y - 64, 1);
        this.spawnExplosion(boss.x - 24, boss.y - 82, -1);
        this.spawnExplosion(boss.x + 24, boss.y - 46, 1);
        this.spawnCrystalShatterBurst(boss.x, boss.y - 64, 56);
        this.spawnDustBurst(boss.x, boss.y - 64, 24, '#ffffff');
        this.triggerShake(0.45, 11);
        gameAudio.playBossShatterExplosion();
      }

      if (
        boss.defeatHoldTimer >= 1.5 &&
        !this.finalAttackActive &&
        !this.iceRainActive &&
        !this.iceAttackActive &&
        !boss.defeatFinished
      ) {
        boss.defeatFinished = true;
        this.spawnDustBurst(boss.x, boss.y - 54, 24, '#ffd95e');
        this.triggerFinishOverlay();
      }
      return;
    }

    if (this.px < boss.x - 10) boss.facing = 'left';
    else if (this.px > boss.x + 10) boss.facing = 'right';

    if (this.trainingMode) {
      boss.anim = 'idle';
      boss.castKind = null;
      return;
    }

    if (boss.anim === 'idle' || boss.anim === 'walk') {
      boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
      const chillMult = boss.chilledTimer > 0 ? 0.68 : 1;

      // Smoothly glide toward hover target height & preferred mid-range distance
      const idealOffset = this.px < (arenaMin + arenaMax) * 0.5 ? 250 : -250;
      const desiredX = Math.max(arenaMin, Math.min(arenaMax, this.px + idealOffset));
      const dx = desiredX - boss.x;
      const dy = boss.archTargetY - boss.y;
      const moveSpeed = (165 + (bossTier - 1) * 14) * chillMult;
      boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * dt)));
      boss.y += Math.sign(dy) * Math.min(Math.abs(dy), 115 * dt);

      if (boss.attackCooldown <= 0 && boss.stateTimer >= 0.75) {
        const roll = Math.random();
        if (roll < 0.42) {
          boss.anim = 'boulder_toss';
          boss.castKind = 'arcane_orb';
        } else if (roll < 0.74) {
          boss.anim = 'laser_beam';
          boss.castKind = 'sky_rain';
        } else {
          boss.anim = 'ground_slam';
          boss.castKind = 'frost_nova';
        }
        boss.stateTimer = 0;
        boss.projectileFired = false;
        boss.attackCooldown = Math.max(1.25, 2.0 - (bossTier - 1) * 0.14);
      }
    } else {
      // Casting windup -> release -> recover
      if (boss.stateTimer >= 0.36 && !boss.projectileFired) {
        boss.projectileFired = true;
        const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;

        if (boss.castKind === 'arcane_orb') {
          const spawnX = boss.x + dir * 28;
          const spawnY = boss.y - 68;
          const targetY = this.py - (this.crouching ? CROUCH_H * 0.5 : STAND_H * 0.55);
          const dx = this.px - spawnX;
          const dy = targetY - spawnY;
          const len = Math.max(1, Math.hypot(dx, dy));
          const speed = 290 + (bossTier - 1) * 20;
          for (const spreadVy of [-42, 42]) {
            this.bossProjectiles.push({
              id: this.nextProjectileId++,
              kind: 'arcane_orb',
              x: spawnX,
              y: spawnY,
              vx: (dx / len) * speed,
              vy: (dy / len) * speed + spreadVy,
              gravity: 0,
              dir,
              age: 0,
            });
          }
          gameAudio.playArchmageCast('orb');
          this.spawnDustBurst(spawnX, spawnY, 12, '#c084fc');
        } else if (boss.castKind === 'sky_rain') {
          const count = Math.min(5, 3 + Math.floor(bossTier / 2));
          for (let k = 0; k < count; k++) {
            const offset = (k - (count - 1) / 2) * 105 + (Math.random() - 0.5) * 32;
            const wx = Math.max(arenaMin - 40, Math.min(arenaMax + 40, this.px + offset));
            this.skyWarnings.push({
              id: this.nextProjectileId++,
              x: wx,
              targetY: groundY,
              timer: 0.68,
              maxTimer: 0.68,
            });
          }
          gameAudio.playArchmageCast('rain');
          this.spawnDustBurst(boss.x, boss.y - 96, 14, '#f472b6');
        } else if (boss.castKind === 'frost_nova') {
          // Arcane blink to opposite side of player + fire dual frost waves!
          this.spawnDustBurst(boss.x, boss.y - 60, 18, '#67e8f9');
          const blinkRight = this.px < (arenaMin + arenaMax) * 0.5;
          const nextX = blinkRight
            ? Math.min(arenaMax, Math.max(arenaMin + 120, this.px + 290))
            : Math.max(arenaMin, Math.min(arenaMax - 120, this.px - 290));
          const highPerch = Math.random() > 0.45;
          boss.x = nextX;
          boss.archTargetY = highPerch ? groundY - 146 : groundY - 94;
          boss.y = boss.archTargetY;
          boss.teleportFlash = 0.25;

          for (const waveDir of [-1, 1] as const) {
            this.bossProjectiles.push({
              id: this.nextProjectileId++,
              kind: 'frost_wave',
              x: boss.x + waveDir * 24,
              y: groundY - 26,
              vx: waveDir * 270,
              vy: 0,
              gravity: 0,
              dir: waveDir,
              age: 0,
            });
          }
          gameAudio.playArchmageCast('blink');
          this.spawnDustBurst(boss.x, boss.y - 60, 20, '#67e8f9');
        }
      }

      if (boss.stateTimer >= 0.78) {
        boss.anim = 'walk';
        boss.castKind = null;
        boss.stateTimer = 0;
        boss.archTargetY = groundY - (Math.random() > 0.5 ? 132 : 92);
      }
    }

    // Contact damage against Archmage hurtbox
    if (this.invulnTimer <= 0) {
      const activeW = this.crouching ? CROUCH_W : STAND_W;
      const activeH = this.crouching ? CROUCH_H : STAND_H;
      const bodyRect = this.getBossHurtRect(boss);
      if (
        this.px + activeW / 2 > bodyRect.left + 8 &&
        this.px - activeW / 2 < bodyRect.right - 8 &&
        this.py > bodyRect.top + 8 &&
        this.py - activeH < bodyRect.bottom - 8
      ) {
        this.applyDamage(20, false, Math.sign(this.px - boss.x) || -1);
      }
    }
  }

  private updateProceduralBossDefeat(dt: number, boss: BossState, groundY: number, shardColor: string) {
    const prevTimer = boss.defeatHoldTimer;
    boss.defeatHoldTimer += dt;

    if (boss.defeatHoldTimer < 0.85) {
      boss.y = Math.min(groundY - 22, boss.y + 38 * dt);
      const stageTimes = [0.18, 0.36, 0.54, 0.7];
      const offsets: [number, number][] = [
        [-22, -88],
        [24, -52],
        [-18, -38],
        [14, -98],
      ];
      stageTimes.forEach((st, idx) => {
        if (prevTimer < st && boss.defeatHoldTimer >= st) {
          const [ox, oy] = offsets[idx];
          this.spawnExplosion(boss.x + ox, boss.y + oy, idx % 2 === 0 ? 1 : -1);
          this.spawnDustBurst(boss.x + ox, boss.y + oy, 14, shardColor);
          this.triggerShake(0.18, 6);
          if (idx % 2 === 1) gameAudio.playIceShatter();
        }
      });
    }

    if (prevTimer < 0.85 && boss.defeatHoldTimer >= 0.85) {
      this.spawnExplosion(boss.x, boss.y - 64, 1);
      this.spawnExplosion(boss.x - 24, boss.y - 82, -1);
      this.spawnExplosion(boss.x + 24, boss.y - 46, 1);
      this.spawnDustBurst(boss.x, boss.y - 64, 42, shardColor);
      this.spawnDustBurst(boss.x, boss.y - 64, 24, '#ffffff');
      this.triggerShake(0.45, 11);
      gameAudio.playBossShatterExplosion();
    }

    if (
      boss.defeatHoldTimer >= 1.5 &&
      !this.finalAttackActive &&
      !this.iceRainActive &&
      !this.iceAttackActive &&
      !boss.defeatFinished
    ) {
      boss.defeatFinished = true;
      this.spawnDustBurst(boss.x, boss.y - 54, 24, '#ffd95e');
      this.triggerFinishOverlay();
    }
  }

  private applyBossContactDamage(boss: BossState, amount = 20) {
    if (this.trainingMode || this.invulnTimer > 0) return;
    const activeW = this.crouching ? CROUCH_W : STAND_W;
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const bodyRect = this.getBossHurtRect(boss);
    if (
      this.px + activeW / 2 > bodyRect.left + 8 &&
      this.px - activeW / 2 < bodyRect.right - 8 &&
      this.py > bodyRect.top + 8 &&
      this.py - activeH < bodyRect.bottom - 8
    ) {
      this.applyDamage(amount, false, Math.sign(this.px - boss.x) || -1);
    }
  }

  private updateEmberWyvernBoss(dt: number, boss: BossState) {
    const bossTier = Math.max(1, Math.floor(this.loopCount / 5));
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const arenaMin = Math.max(150, this.level.arenaMinX ?? 180);
    const arenaMax = Math.min(this.level.worldWidth - 150, this.level.arenaMaxX ?? this.level.worldWidth - 150);

    boss.stateTimer += dt;
    if (boss.anim === 'defeat') {
      this.updateProceduralBossDefeat(dt, boss, groundY, '#f97316');
      return;
    }

    if (this.trainingMode) {
      if (this.px < boss.x - 10) boss.facing = 'left';
      else if (this.px > boss.x + 10) boss.facing = 'right';
      boss.anim = 'idle';
      boss.castKind = null;
      return;
    }

    const chillMult = boss.chilledTimer > 0 ? 0.68 : 1;

    if (boss.anim === 'idle' || boss.anim === 'walk') {
      if (this.px < boss.x - 10) boss.facing = 'left';
      else if (this.px > boss.x + 10) boss.facing = 'right';

      boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
      const idealOffset = this.px < (arenaMin + arenaMax) * 0.5 ? 270 : -270;
      const desiredX = Math.max(arenaMin, Math.min(arenaMax, this.px + idealOffset));
      const dx = desiredX - boss.x;
      const dy = boss.archTargetY - boss.y;
      boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + Math.sign(dx) * Math.min(Math.abs(dx), 185 * chillMult * dt)));
      boss.y += Math.sign(dy) * Math.min(Math.abs(dy), 125 * chillMult * dt);

      if (boss.attackCooldown <= 0 && boss.stateTimer >= 0.7) {
        const roll = Math.random();
        if (roll < 0.42) {
          boss.anim = 'boulder_toss';
          boss.castKind = 'flame_sweep';
          boss.archTargetY = groundY - 88;
        } else if (roll < 0.74) {
          boss.anim = 'ground_slam';
          boss.castKind = 'dive_dash';
          boss.archTargetY = groundY - 46;
        } else {
          boss.anim = 'laser_beam';
          boss.castKind = 'meteor_rain';
          boss.archTargetY = groundY - 156;
        }
        boss.stateTimer = 0;
        boss.projectileFired = false;
        boss.attackCooldown = Math.max(1.2, 1.9 - (bossTier - 1) * 0.12);
      }
    } else if (boss.castKind === 'dive_dash') {
      if (boss.stateTimer < 0.34) {
        boss.y += (groundY - 42 - boss.y) * Math.min(1, dt * 8);
      } else if (boss.stateTimer < 1.05) {
        const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
        boss.x += dir * (440 + (bossTier - 1) * 20) * chillMult * dt;
        if (!boss.projectileFired) {
          boss.projectileFired = true;
          gameAudio.playArchmageCast('orb');
          this.triggerShake(0.18, 5);
        }
        if (Math.random() < 0.45) {
          this.spawnDustBurst(boss.x - dir * 24, boss.y - 36, 2, '#f97316');
        }
        if (boss.x <= arenaMin || boss.x >= arenaMax) {
          boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x));
          boss.stateTimer = 1.05;
        }
      } else {
        boss.anim = 'walk';
        boss.castKind = null;
        boss.stateTimer = 0;
        boss.archTargetY = groundY - 126;
      }
    } else {
      if (boss.stateTimer >= 0.34 && !boss.projectileFired) {
        boss.projectileFired = true;
        const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
        if (boss.castKind === 'flame_sweep') {
          const sx = boss.x + dir * 40;
          const sy = boss.y - 68;
          const speed = 320 + (bossTier - 1) * 18;
          for (const vy of [-78, 0, 78]) {
            this.bossProjectiles.push({
              id: this.nextProjectileId++,
              kind: 'ember_fireball',
              x: sx,
              y: sy,
              vx: dir * speed,
              vy,
              gravity: 0,
              dir,
              age: 0,
            });
          }
          gameAudio.playArchmageCast('orb');
          this.spawnDustBurst(sx, sy, 14, '#fb923c');
        } else if (boss.castKind === 'meteor_rain') {
          const count = Math.min(5, 3 + Math.floor(bossTier / 2));
          for (let k = 0; k < count; k++) {
            const offset = (k - (count - 1) / 2) * 112 + (Math.random() - 0.5) * 32;
            const wx = Math.max(arenaMin - 30, Math.min(arenaMax + 30, this.px + offset));
            this.skyWarnings.push({
              id: this.nextProjectileId++,
              kind: 'meteor',
              x: wx,
              targetY: groundY,
              timer: 0.66,
              maxTimer: 0.66,
            });
          }
          gameAudio.playArchmageCast('rain');
          this.spawnDustBurst(boss.x, boss.y - 98, 16, '#f97316');
        }
      }
      if (boss.stateTimer >= 0.78) {
        boss.anim = 'walk';
        boss.castKind = null;
        boss.stateTimer = 0;
        boss.archTargetY = groundY - (Math.random() > 0.5 ? 142 : 106);
      }
    }

    this.applyBossContactDamage(boss, 22);
  }

  private updateStormColossusBoss(dt: number, boss: BossState) {
    const bossTier = Math.max(1, Math.floor(this.loopCount / 5));
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const arenaMin = Math.max(150, this.level.arenaMinX ?? 180);
    const arenaMax = Math.min(this.level.worldWidth - 150, this.level.arenaMaxX ?? this.level.worldWidth - 150);

    boss.stateTimer += dt;
    if (boss.anim === 'defeat') {
      this.updateProceduralBossDefeat(dt, boss, groundY, '#facc15');
      return;
    }

    if (this.px < boss.x - 10) boss.facing = 'left';
    else if (this.px > boss.x + 10) boss.facing = 'right';

    if (this.trainingMode) {
      boss.anim = 'idle';
      boss.castKind = null;
      return;
    }

    const chillMult = boss.chilledTimer > 0 ? 0.68 : 1;

    if (boss.anim === 'idle' || boss.anim === 'walk') {
      boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
      const idealOffset = this.px < (arenaMin + arenaMax) * 0.5 ? 255 : -255;
      const desiredX = Math.max(arenaMin, Math.min(arenaMax, this.px + idealOffset));
      const dx = desiredX - boss.x;
      const dy = boss.archTargetY - boss.y;
      boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + Math.sign(dx) * Math.min(Math.abs(dx), 145 * chillMult * dt)));
      boss.y += Math.sign(dy) * Math.min(Math.abs(dy), 100 * chillMult * dt);

      if (boss.attackCooldown <= 0 && boss.stateTimer >= 0.72) {
        const roll = Math.random();
        if (roll < 0.38) {
          boss.anim = 'laser_beam';
          boss.castKind = 'lightning_strikes';
        } else if (roll < 0.72) {
          boss.anim = 'boulder_toss';
          boss.castKind = 'volt_orb';
        } else {
          boss.anim = 'ground_slam';
          boss.castKind = 'surge_slam';
        }
        boss.stateTimer = 0;
        boss.projectileFired = false;
        boss.attackCooldown = Math.max(1.25, 1.95 - (bossTier - 1) * 0.14);
      }
    } else {
      if (boss.stateTimer >= 0.36 && !boss.projectileFired) {
        boss.projectileFired = true;
        const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;

        if (boss.castKind === 'lightning_strikes') {
          const count = Math.min(5, 3 + Math.floor(bossTier / 2));
          for (let k = 0; k < count; k++) {
            const offset = (k - (count - 1) / 2) * 98 + (Math.random() - 0.5) * 24;
            const wx = Math.max(arenaMin - 30, Math.min(arenaMax + 30, this.px + offset));
            this.skyWarnings.push({
              id: this.nextProjectileId++,
              kind: 'lightning',
              x: wx,
              targetY: groundY,
              timer: 0.58,
              maxTimer: 0.58,
            });
          }
          gameAudio.playArchmageCast('rain');
          this.spawnDustBurst(boss.x, boss.y - 110, 16, '#facc15');
        } else if (boss.castKind === 'volt_orb') {
          const sx = boss.x + dir * 38;
          const speed = 335 + (bossTier - 1) * 18;
          for (const heightOff of [42, 86]) {
            this.bossProjectiles.push({
              id: this.nextProjectileId++,
              kind: 'volt_orb',
              x: sx,
              y: groundY - heightOff,
              vx: dir * speed,
              vy: 0,
              gravity: 0,
              dir,
              age: 0,
            });
          }
          gameAudio.playArchmageCast('orb');
          this.spawnDustBurst(sx, boss.y - 68, 14, '#38bdf8');
        } else if (boss.castKind === 'surge_slam') {
          this.triggerShake(0.24, 7);
          gameAudio.playLand();
          for (const waveDir of [-1, 1] as const) {
            this.bossProjectiles.push({
              id: this.nextProjectileId++,
              kind: 'volt_wave',
              x: boss.x + waveDir * 28,
              y: groundY - 26,
              vx: waveDir * (305 + (bossTier - 1) * 16),
              vy: 0,
              gravity: 0,
              dir: waveDir,
              age: 0,
            });
          }
          this.spawnDustBurst(boss.x, groundY - 12, 22, '#facc15');
        }
      }
      if (boss.stateTimer >= 0.8) {
        boss.anim = 'walk';
        boss.castKind = null;
        boss.stateTimer = 0;
        boss.archTargetY = groundY - (Math.random() > 0.5 ? 116 : 86);
      }
    }

    this.applyBossContactDamage(boss, 22);
  }

  private updateShadowReaperBoss(dt: number, boss: BossState) {
    const bossTier = Math.max(1, Math.floor(this.loopCount / 5));
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const arenaMin = Math.max(150, this.level.arenaMinX ?? 180);
    const arenaMax = Math.min(this.level.worldWidth - 150, this.level.arenaMaxX ?? this.level.worldWidth - 150);

    boss.stateTimer += dt;
    if (boss.anim === 'defeat') {
      this.updateProceduralBossDefeat(dt, boss, groundY, '#a855f7');
      return;
    }

    if (this.px < boss.x - 10) boss.facing = 'left';
    else if (this.px > boss.x + 10) boss.facing = 'right';

    if (this.trainingMode) {
      boss.anim = 'idle';
      boss.castKind = null;
      return;
    }

    const chillMult = boss.chilledTimer > 0 ? 0.68 : 1;

    if (boss.anim === 'idle' || boss.anim === 'walk') {
      boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
      const idealOffset = this.px < (arenaMin + arenaMax) * 0.5 ? 235 : -235;
      const desiredX = Math.max(arenaMin, Math.min(arenaMax, this.px + idealOffset));
      const dx = desiredX - boss.x;
      const dy = boss.archTargetY - boss.y;
      boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + Math.sign(dx) * Math.min(Math.abs(dx), 205 * chillMult * dt)));
      boss.y += Math.sign(dy) * Math.min(Math.abs(dy), 125 * chillMult * dt);

      if (boss.attackCooldown <= 0 && boss.stateTimer >= 0.65) {
        const roll = Math.random();
        if (roll < 0.4) {
          boss.anim = 'ground_slam';
          boss.castKind = 'scythe_slash';
        } else if (roll < 0.74) {
          boss.anim = 'boulder_toss';
          boss.castKind = 'soul_barrage';
        } else {
          boss.anim = 'laser_beam';
          boss.castKind = 'abyss_rain';
        }
        boss.stateTimer = 0;
        boss.projectileFired = false;
        boss.attackCooldown = Math.max(1.15, 1.8 - (bossTier - 1) * 0.14);
      }
    } else {
      if (boss.stateTimer >= 0.34 && !boss.projectileFired) {
        boss.projectileFired = true;
        if (boss.castKind === 'scythe_slash') {
          this.spawnDustBurst(boss.x, boss.y - 60, 18, '#a855f7');
          const blinkRight = this.px < (arenaMin + arenaMax) * 0.5;
          boss.x = blinkRight
            ? Math.min(arenaMax, Math.max(arenaMin + 100, this.px + 200))
            : Math.max(arenaMin, Math.min(arenaMax - 100, this.px - 200));
          boss.y = groundY - 62;
          boss.archTargetY = boss.y;
          boss.teleportFlash = 0.25;
          boss.facing = this.px < boss.x ? 'left' : 'right';
          const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
          this.bossProjectiles.push({
            id: this.nextProjectileId++,
            kind: 'scythe_wave',
            x: boss.x + dir * 28,
            y: groundY - 56,
            vx: dir * (395 + (bossTier - 1) * 20),
            vy: 0,
            gravity: 0,
            dir,
            age: 0,
          });
          gameAudio.playArchmageCast('blink');
          this.spawnDustBurst(boss.x, boss.y - 54, 18, '#2dd4bf');
        } else if (boss.castKind === 'soul_barrage') {
          const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
          const sx = boss.x + dir * 30;
          const sy = boss.y - 72;
          const targetY = this.py - (this.crouching ? CROUCH_H * 0.5 : STAND_H * 0.55);
          const dx = this.px - sx;
          const dy = targetY - sy;
          const len = Math.max(1, Math.hypot(dx, dy));
          const speed = 310 + (bossTier - 1) * 18;
          for (const spreadVy of [-55, 0, 55]) {
            this.bossProjectiles.push({
              id: this.nextProjectileId++,
              kind: 'soul_orb',
              x: sx,
              y: sy,
              vx: (dx / len) * speed,
              vy: (dy / len) * speed + spreadVy,
              gravity: 0,
              dir,
              age: 0,
            });
          }
          gameAudio.playArchmageCast('orb');
          this.spawnDustBurst(sx, sy, 14, '#e879f9');
        } else if (boss.castKind === 'abyss_rain') {
          const count = Math.min(5, 3 + Math.floor(bossTier / 2));
          for (let k = 0; k < count; k++) {
            const offset = (k - (count - 1) / 2) * 102 + (Math.random() - 0.5) * 28;
            const wx = Math.max(arenaMin - 30, Math.min(arenaMax + 30, this.px + offset));
            this.skyWarnings.push({
              id: this.nextProjectileId++,
              kind: 'abyss',
              x: wx,
              targetY: groundY,
              timer: 0.64,
              maxTimer: 0.64,
            });
          }
          gameAudio.playArchmageCast('rain');
          this.spawnDustBurst(boss.x, boss.y - 96, 16, '#a855f7');
        }
      }
      if (boss.stateTimer >= 0.74) {
        boss.anim = 'walk';
        boss.castKind = null;
        boss.stateTimer = 0;
        boss.archTargetY = groundY - (Math.random() > 0.5 ? 128 : 88);
      }
    }

    this.applyBossContactDamage(boss, 24);
  }

  private getBoltScale(): number {
    const suggested = this.sprites.bolt?.config.meta.suggestedScale ?? 1.0;
    return suggested * BOLT_SCALE;
  }

  private resolveBoltSeqName(anim: BoltAnimName): BoltAnimName {
    const boltAssets = this.sprites.bolt;
    if (!boltAssets) return 'idle';
    const seqs = boltAssets.config.character.sequences;
    const direct = seqs[anim];
    if (direct && !direct.placeholder) return anim;
    const fallback = boltAssets.config.meta.stateFallbacks?.[anim];
    if (fallback && seqs[fallback]) {
      // Keep defeat holding blink_3 (frame 24) when JSON provides placeholder defeat sequence
      if (anim === 'defeat' && direct?.sequence?.length) return 'defeat';
      if (anim === 'taunt') return fallback;
    }
    return direct ? anim : 'idle';
  }

  private resolveBoltCharacterFrameIndex(animName: BoltAnimName, stepIdx: number): number {
    const boltAssets = this.sprites.bolt;
    if (!boltAssets) return 0;
    const seqName = this.resolveBoltSeqName(animName);
    const seq = boltAssets.config.character.sequences[seqName];
    if (!seq || seq.sequence.length === 0) return 0;
    const clamped = Math.min(Math.max(0, stepIdx), seq.sequence.length - 1);
    const step = seq.sequence[clamped];
    if (typeof step.frame === 'number' && boltAssets.characterFrames[step.frame]) {
      return step.frame;
    }
    const byName = boltAssets.frameIndexByName[step.name];
    return typeof byName === 'number' ? byName : 0;
  }

  private getBoltWorldBox(
    px: number,
    py: number,
    facing: 'right' | 'left',
    box: BoltBox,
  ): { left: number; top: number; right: number; bottom: number; width: number; height: number } {
    const scale = this.getBoltScale();
    const facingDir = facing === 'right' ? 1 : -1;
    // meta.flip.hitboxX: worldLeft = P.x + (facing > 0 ? x : -(x + width))
    const left = px + (facingDir > 0 ? box.x * scale : -(box.x + box.width) * scale);
    const width = box.width * scale;
    const top = py + box.y * scale;
    const height = box.height * scale;
    return {
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
    };
  }

  private spawnBoltEffect(
    effectName: string,
    originX: number,
    originY: number,
    facing: 'right' | 'left',
    eventOffset?: { x: number; y: number },
    durationSec = 0.28,
  ) {
    const boltAssets = this.sprites.bolt;
    if (!boltAssets || !boltAssets.effectFrames[effectName]) return;
    const meta = boltAssets.effectMetaByName[effectName];
    if (!meta) return;
    const scale = this.getBoltScale();
    const offX = eventOffset?.x ?? meta.offset.x ?? 0;
    const offY = eventOffset?.y ?? meta.offset.y ?? 0;
    const facingDir = facing === 'right' ? 1 : -1;
    // meta.flip.effectOffsetX: local = offset.x - effect.pivot.x; worldLeft = P.x + (facing > 0 ? local : -(local + effect.width))
    const localX = offX - meta.pivot.x;
    const worldLeft =
      originX + (facingDir > 0 ? localX * scale : -(localX + meta.width) * scale);
    const worldTop = originY + (offY - meta.pivot.y) * scale;
    this.boltActiveEffects.push({
      name: effectName,
      x: worldLeft,
      y: worldTop,
      facing,
      age: 0,
      duration: durationSec,
      scale,
    });
  }

  private updateBoltEffects(dt: number) {
    for (let i = this.boltActiveEffects.length - 1; i >= 0; i--) {
      const fx = this.boltActiveEffects[i];
      fx.age += dt;
      if (fx.age >= fx.duration) {
        this.boltActiveEffects.splice(i, 1);
      }
    }
  }

  private drawBoltEffects(ctx: CanvasRenderingContext2D) {
    const boltAssets = this.sprites.bolt;
    if (!boltAssets || this.boltActiveEffects.length === 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const fx of this.boltActiveEffects) {
      const frameCanvas = boltAssets.effectFrames[fx.name];
      const meta = boltAssets.effectMetaByName[fx.name];
      if (!frameCanvas || !meta) continue;
      const progress = fx.age / Math.max(0.01, fx.duration);
      const alpha = progress < 0.65 ? 1 : Math.max(0, 1 - (progress - 0.65) / 0.35);
      const drawW = Math.round(meta.width * fx.scale);
      const drawH = Math.round(meta.height * fx.scale);
      const sx = Math.round(fx.x - this.camX);
      const sy = Math.round(fx.y);
      ctx.globalAlpha = alpha;
      if (fx.facing === 'left') {
        ctx.save();
        ctx.translate(sx + drawW, sy);
        ctx.scale(-1, 1);
        ctx.drawImage(frameCanvas, 0, 0, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(frameCanvas, sx, sy, drawW, drawH);
      }
    }
    ctx.restore();
  }

  private setBoltBossAnim(boss: BossState, next: BoltAnimName) {
    if (boss.boltAnim === next) return;
    boss.boltAnim = next;
    boss.boltFramePos = 0;
    boss.boltFrameElapsedMs = 0;
    boss.boltEventsFired = new Set();
  }

  private advanceBoltFrame(
    animName: BoltAnimName,
    framePos: number,
    elapsedMs: number,
    dt: number,
  ): { framePos: number; elapsedMs: number; finished: boolean; nextAnim: BoltAnimName | null } {
    const boltAssets = this.sprites.bolt;
    if (!boltAssets) return { framePos: 0, elapsedMs: 0, finished: true, nextAnim: null };
    const seqName = this.resolveBoltSeqName(animName);
    const def = boltAssets.config.character.sequences[seqName];
    if (!def || def.sequence.length === 0) {
      return { framePos: 0, elapsedMs: 0, finished: true, nextAnim: null };
    }
    let pos = Math.min(Math.max(0, framePos), def.sequence.length - 1);
    let acc = elapsedMs + dt * 1000;
    let finished = false;
    let guard = 0;
    while (guard < 8) {
      guard++;
      const stepDurMs = Math.max(20, def.sequence[pos]?.durationMs ?? 120);
      if (acc < stepDurMs) break;
      acc -= stepDurMs;
      if (pos < def.sequence.length - 1) {
        pos++;
      } else if (def.loop) {
        pos = 0;
      } else {
        finished = true;
        if (def.holdLastFrame) {
          pos = def.sequence.length - 1;
        }
        acc = 0;
        break;
      }
    }
    return { framePos: pos, elapsedMs: acc, finished, nextAnim: def.next };
  }

  private getBoltJumpFrameForVy(vy: number): number {
    // jump sequence (0..3): takeoff=0, ascend=1..2, apex=3
    if (vy < -360) return 0;
    if (vy < -180) return 1;
    if (vy < -40) return 2;
    return 3;
  }

  private updateBoltBoss(dt: number, boss: BossState) {
    const boltAssets = this.sprites.bolt;
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const arenaMin = Math.max(96, this.level.arenaMinX ?? 130);
    const arenaMax = Math.min(this.level.worldWidth - 96, this.level.arenaMaxX ?? this.level.worldWidth - 130);
    const chillMult = boss.chilledTimer > 0 ? 0.65 : 1;

    boss.stateTimer += dt;
    if (!boss.boltEventsFired) boss.boltEventsFired = new Set();
    if (!boss.boltHitCooldowns) boss.boltHitCooldowns = {};
    for (const k of Object.keys(boss.boltHitCooldowns) as BoltAttackKey[]) {
      const rem = (boss.boltHitCooldowns[k] ?? 0) - dt * 1000;
      if (rem <= 0) delete boss.boltHitCooldowns[k];
      else boss.boltHitCooldowns[k] = rem;
    }

    // Ground gravity if jumping/falling
    const wasBoltGrounded = boss.boltGrounded ?? true;
    if (!boss.boltGrounded || (boss.boltVy ?? 0) !== 0 || boss.y < groundY) {
      boss.boltVy = (boss.boltVy ?? 0) + GRAVITY * dt;
      boss.y += boss.boltVy * dt;
      if (boss.y >= groundY) {
        boss.y = groundY;
        boss.boltVy = 0;
        boss.boltGrounded = true;
        if (!wasBoltGrounded) {
          this.setBoltBossAnim(boss, 'land');
          boss.anim = 'ground_slam';
          boss.castKind = null;
          boss.stateTimer = 0;
        }
      }
    }

    // Defeated state (fallback defeat -> blink_3 fallen pose + triggers befriending dialogue)
    if (boss.anim === 'defeat') {
      const next = this.advanceBoltFrame(
        'defeat',
        boss.boltFramePos ?? 0,
        boss.boltFrameElapsedMs ?? 0,
        dt,
      );
      boss.boltAnim = 'defeat';
      boss.boltFramePos = next.framePos;
      boss.boltFrameElapsedMs = next.elapsedMs;
      boss.defeatHoldTimer += dt;

      if (this.trainingMode) {
        if (boss.defeatHoldTimer >= 1.2) {
          boss.hp = boss.maxHp;
          boss.defeatHoldTimer = 0;
          boss.defeatFinished = false;
          this.setBossAnim(boss, 'idle');
          this.setBoltBossAnim(boss, 'idle');
          this.spawnBoltEffect('spark_blitz', boss.x, boss.y - 44, boss.facing, { x: 0, y: 0 }, 0.25);
          this.emitHudSnapshot();
        }
        return;
      }

      if (
        boss.defeatHoldTimer >= 0.45 &&
        !boss.boltDefeatDialogueSent &&
        !this.finalAttackActive &&
        !this.iceRainActive &&
        !this.iceAttackActive
      ) {
        boss.boltDefeatDialogueSent = true;
        this.boltDefeatedHold = true;
        this.emitHudSnapshot();
        return;
      }

      if (
        boss.defeatHoldTimer >= 0.9 &&
        !this.dialoguePaused &&
        !this.finalAttackActive &&
        !this.iceRainActive &&
        !this.iceAttackActive &&
        !boss.defeatFinished
      ) {
        boss.defeatFinished = true;
        this.boltDefeatedHold = false;
        this.spawnBoltEffect('electric_aura', boss.x, boss.y, boss.facing, { x: 0, y: 0 }, 0.35);
        this.triggerFinishOverlay();
      }
      return;
    }

    // Passive in Training Arena (idle bob stance)
    if (this.trainingMode) {
      if (this.px < boss.x - 10) boss.facing = 'left';
      else if (this.px > boss.x + 10) boss.facing = 'right';
      const next = this.advanceBoltFrame(
        'idle',
        boss.boltFramePos ?? 0,
        boss.boltFrameElapsedMs ?? 0,
        dt,
      );
      boss.boltAnim = 'idle';
      boss.boltFramePos = next.framePos;
      boss.boltFrameElapsedMs = next.elapsedMs;
      return;
    }

    // Active rival AI: rapid melee, tactical leaps, yellow lightning blink & bolt_efek.png events
    boss.boltBlinkCooldown = Math.max(0, (boss.boltBlinkCooldown ?? 0) - dt);
    boss.boltJumpCooldown = Math.max(0, (boss.boltJumpCooldown ?? 0) - dt);
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const facingDir: 1 | -1 = boss.facing === 'right' ? 1 : -1;

    const blinkBoltNearPlayer = (side: 1 | -1, offset = 68) => {
      const oldX = boss.x;
      const oldY = boss.y - 54;
      const targetX = Math.max(
        arenaMin + 28,
        Math.min(arenaMax - 28, this.px + side * offset),
      );
      this.spawnBoltEffect('lightning_trail', oldX, oldY, boss.facing, { x: 0, y: 0 }, 0.22);
      this.spawnLightningBolt(oldX, oldY, targetX, boss.y - 54, 0.2);
      boss.x = targetX;
      boss.y = groundY;
      boss.boltVy = 0;
      boss.boltGrounded = true;
      boss.teleportFlash = 0.2;
      boss.facing = this.px >= boss.x ? 'right' : 'left';
      this.spawnBoltEffect('spark_blitz', boss.x, boss.y - 44, boss.facing, { x: 0, y: 0 }, 0.22);
      gameAudio.playArchmageCast('blink');
    };

    const tryBoltAttackHitbox = (attackKey: BoltAttackKey) => {
      if (!boltAssets || this.trainingMode || this.invulnTimer > 0) return false;
      if (boss.boltHitCooldowns?.[attackKey]) return false;
      const atkDef = boltAssets.config.attacks[attackKey];
      if (!atkDef) return false;
      const rect = this.getBoltWorldBox(boss.x, boss.y, boss.facing, atkDef.hitbox);
      const pLeft = this.px - STAND_W / 2;
      const pRight = this.px + STAND_W / 2;
      const pTop = this.py - activeH;
      const pBottom = this.py;
      if (pRight > rect.left && pLeft < rect.right && pBottom > rect.top && pTop < rect.bottom) {
        if (!boss.boltHitCooldowns) boss.boltHitCooldowns = {};
        boss.boltHitCooldowns[attackKey] = atkDef.hitCooldownMs;
        // meta.flip.knockbackX: facing left negates x knockback
        const kbDir: 1 | -1 = atkDef.knockback.x * facingDir >= 0 ? 1 : -1;
        this.applyDamage(atkDef.damage, false, kbDir);
        if (atkDef.knockback.y < -80 && this.shieldTimer <= 0) {
          this.vy = Math.min(this.vy, atkDef.knockback.y * 0.72);
        }
        this.spawnBoltEffect('spark_blitz', this.px, this.py - activeH * 0.45, boss.facing, { x: 0, y: 0 }, 0.18);
        this.triggerShake(0.14, 4);
        return true;
      }
      return false;
    };

    // Execute sequence events for current active animation frame
    const curAnim: BoltAnimName = boss.boltAnim ?? 'idle';
    if (boltAssets) {
      const seqName = this.resolveBoltSeqName(curAnim);
      const seqDef = boltAssets.config.character.sequences[seqName];
      const stepIdx = boss.boltFramePos ?? 0;
      if (seqDef) {
        for (let ei = 0; ei < seqDef.events.length; ei++) {
          const ev = seqDef.events[ei];
          if (ev.frame !== stepIdx) continue;
          const evKey = `${seqName}:${ev.frame}:${ei}`;
          if (ev.type === 'spawnEffect' && ev.effect && !boss.boltEventsFired.has(evKey)) {
            boss.boltEventsFired.add(evKey);
            this.spawnBoltEffect(ev.effect, boss.x, boss.y, boss.facing, ev.offset, 0.28);
            if (ev.effect === 'ground_burst') {
              this.spawnDustBurst(boss.x, boss.y - 4, 10, '#fef08a');
            }
          } else if (ev.type === 'cameraShake' && !boss.boltEventsFired.has(evKey)) {
            boss.boltEventsFired.add(evKey);
            this.triggerShake((ev.durationMs ?? 120) / 1000, 4);
          } else if (ev.type === 'hitbox' && ev.attack) {
            tryBoltAttackHitbox(ev.attack);
            if (!boss.boltEventsFired.has(evKey)) {
              boss.boltEventsFired.add(evKey);
              if (ev.attack === 'thunder_blink_strike') {
                const behindSide: 1 | -1 = boss.x < this.px ? 1 : -1;
                blinkBoltNearPlayer(behindSide, 68);
              } else {
                this.spawnBoltEffect(
                  ev.attack === 'lightning_kick' ? 'lightning_arc' : 'spark_blitz',
                  boss.x + facingDir * 44,
                  boss.y - 54,
                  boss.facing,
                  { x: 0, y: 0 },
                  0.16,
                );
              }
              gameAudio.playArchmageCast('blink');
            }
          }
        }
      }
    }

    // Lock movement while in land/rapid_strike/thunder_blink/taunt
    if (curAnim === 'land' || curAnim === 'rapid_strike' || curAnim === 'thunder_blink' || curAnim === 'taunt') {
      if (curAnim === 'rapid_strike') {
        boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + facingDir * 72 * chillMult * dt));
      } else if (curAnim === 'thunder_blink' && (boss.boltFramePos ?? 0) === 1) {
        boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + facingDir * 145 * chillMult * dt));
      }
      const next = this.advanceBoltFrame(curAnim, boss.boltFramePos ?? 0, boss.boltFrameElapsedMs ?? 0, dt);
      boss.boltFramePos = next.framePos;
      boss.boltFrameElapsedMs = next.elapsedMs;
      if (next.finished) {
        if (curAnim === 'thunder_blink') {
          boss.boltBlinkCooldown = 2.6;
        }
        boss.anim = 'idle';
        boss.castKind = null;
        boss.stateTimer = 0;
        this.setBoltBossAnim(boss, next.nextAnim ?? 'idle');
      }
    } else if (!boss.boltGrounded) {
      boss.facing = this.px < boss.x ? 'left' : 'right';
      const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
      const dist = Math.abs(this.px - boss.x);
      if (dist > 36) {
        boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + dir * 225 * chillMult * dt));
      }
      if ((boss.boltVy ?? 0) < 0) {
        if (boss.boltAnim !== 'jump') this.setBoltBossAnim(boss, 'jump');
        boss.boltFramePos = this.getBoltJumpFrameForVy(boss.boltVy ?? 0);
        boss.boltFrameElapsedMs = 0;
      } else {
        if (boss.boltAnim !== 'fall') this.setBoltBossAnim(boss, 'fall');
        const next = this.advanceBoltFrame('fall', boss.boltFramePos ?? 0, boss.boltFrameElapsedMs ?? 0, dt);
        boss.boltFramePos = next.framePos;
        boss.boltFrameElapsedMs = next.elapsedMs;
      }
    } else {
      boss.facing = this.px < boss.x ? 'left' : 'right';
      boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
      const dist = Math.abs(this.px - boss.x);
      const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;

      if (boss.boltBlinkCooldown <= 0 && dist > 280) {
        const behindSide: 1 | -1 = this.px >= boss.x ? 1 : -1;
        blinkBoltNearPlayer(behindSide, 84);
        boss.boltBlinkCooldown = 2.6 + Math.random() * 1.4;
      } else if (boss.boltJumpCooldown <= 0 && dist > 135 && dist <= 275 && Math.random() < 0.32 * dt * 10) {
        boss.boltVy = -585;
        boss.boltGrounded = false;
        boss.boltJumpCooldown = 2.6 + Math.random() * 1.4;
        this.setBoltBossAnim(boss, 'jump');
        this.spawnDustBurst(boss.x, boss.y - 2, 8, '#fef08a');
      } else if (dist > 155) {
        this.setBoltBossAnim(boss, 'run');
        boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + dir * 215 * chillMult * dt));
      } else if (dist > 78) {
        this.setBoltBossAnim(boss, 'walk');
        boss.x = Math.max(arenaMin, Math.min(arenaMax, boss.x + dir * 125 * chillMult * dt));
      } else {
        this.setBoltBossAnim(boss, 'idle');
      }

      if (boss.attackCooldown <= 0 && dist <= 122 && boss.boltGrounded) {
        const roll = Math.random();
        boss.stateTimer = 0;
        boss.anim = 'ground_slam';
        if (roll < 0.72) {
          boss.castKind = 'bolt_combo';
          this.setBoltBossAnim(boss, 'rapid_strike');
        } else {
          boss.castKind = 'bolt_kedip';
          this.setBoltBossAnim(boss, 'thunder_blink');
        }
        boss.attackCooldown = 1.05 + Math.random() * 0.55;
      }

      const next = this.advanceBoltFrame(
        boss.boltAnim ?? 'idle',
        boss.boltFramePos ?? 0,
        boss.boltFrameElapsedMs ?? 0,
        dt,
      );
      boss.boltFramePos = next.framePos;
      boss.boltFrameElapsedMs = next.elapsedMs;
    }

    this.applyBossContactDamage(boss, 18);
  }

  private applyBoltAssistStrike(
    bossDmg: number,
    hazardDmg: number,
    isBlinkDash: boolean,
  ) {
    if (this.boss && this.boss.anim !== 'defeat') {
      if (this.isBossInvulnerable(this.boss)) {
        return;
      }
      const groundY = this.level.bossSpawnY ?? this.boss.y;
      if (isBlinkDash) {
        const oldX = this.boltAssistX;
        this.spawnDustBurst(oldX, this.boltAssistY - 48, 12, '#fef9c3');
        const nextSide: 1 | -1 = this.boss.x >= this.boltAssistX ? -1 : 1;
        this.boltAssistX = Math.max(
          40,
          Math.min(this.level.worldWidth - 40, this.boss.x + nextSide * 68),
        );
        this.boltAssistY = groundY;
        this.spawnLightningBolt(oldX, groundY - 58, this.boltAssistX, groundY - 58, 0.2);
      }
      this.boltAssistDir = this.boss.x >= this.boltAssistX ? 1 : -1;
      this.boss.hp = Math.max(0, this.boss.hp - bossDmg);
      this.boss.hurtFlashTimer = 0.24;
      this.triggerShake(isBlinkDash ? 0.22 : 0.14, isBlinkDash ? 6 : 4);
      this.spawnExplosion(this.boss.x, this.boss.y - 60, this.boltAssistDir);
      this.spawnDustBurst(this.boss.x, this.boss.y - 60, isBlinkDash ? 20 : 12, '#facc15');
      gameAudio.playArchmageCast('blink');
      if (this.boss.hp <= 0) {
        this.handleBossDefeated(this.boss, '#facc15', 500, 25);
      } else if (this.boss.kind === 'final_boss') {
        this.onFinalBossHitReaction(this.boss, false);
      }
      this.emitHudSnapshot();
      return;
    }

    const strikeCenter = this.boltAssistX + this.boltAssistDir * 85;
    let hitAny = false;
    for (let i = this.level.hazards.length - 1; i >= 0; i--) {
      const h = this.level.hazards[i];
      if (Math.abs(h.x - strikeCenter) <= 130) {
        hitAny = true;
        h.hp -= hazardDmg;
        h.hurtFlashTimer = 0.22;
        this.spawnDustBurst(h.x, h.y, 12, '#facc15');
        if (h.hp <= 0) {
          this.spawnExplosion(h.x, h.y, this.boltAssistDir);
          this.level.hazards.splice(i, 1);
          this.defeatedHazards++;
          this.score += 100;
        }
      }
    }
    this.spawnDustBurst(strikeCenter, this.boltAssistY - 36, hitAny ? 16 : 8, '#facc15');
    if (hitAny) {
      this.triggerShake(0.14, 4);
      gameAudio.playArchmageCast('blink');
    }
  }

  private getBoltPlatformSurfaceYAt(p: Platform, x: number): number {
    if (p.kind === 'stairs') {
      const t = Math.max(0, Math.min(1, (x - p.x) / Math.max(1, p.w)));
      const ratio = (p.stairDir ?? 'up') === 'up' ? 1 - t : t;
      return p.y + p.h * ratio;
    }
    return p.y;
  }

  private findBoltSupportPlatformAt(
    x: number,
    y: number,
    toleranceY = 12,
    ignoreOneWay = false,
  ): Platform | null {
    for (const p of this.level.platforms) {
      if (ignoreOneWay && p.oneWay) continue;
      if (x < p.x - 8 || x > p.x + p.w + 8) continue;
      const surfY = this.getBoltPlatformSurfaceYAt(p, x);
      if (Math.abs(y - surfY) <= toleranceY) {
        return p;
      }
    }
    return null;
  }

  private findBoltLandingSurfaceBelow(x: number, fromY: number): number | null {
    let bestY: number | null = null;
    for (const p of this.level.platforms) {
      if (x < p.x - 4 || x > p.x + p.w + 4) continue;
      const surfY = this.getBoltPlatformSurfaceYAt(p, x);
      if (surfY >= fromY && (bestY === null || surfY < bestY)) {
        bestY = surfY;
      }
    }
    if (this.level.bossSpawnY !== undefined && this.level.bossSpawnY >= fromY) {
      if (bestY === null || this.level.bossSpawnY < bestY) {
        bestY = this.level.bossSpawnY;
      }
    }
    return bestY;
  }

  private setBoltAssistAnim(anim: BoltAnimName) {
    if (this.boltAssistAnim === anim) return;
    const prev = this.boltAssistAnim;
    this.boltAssistAnim = anim;
    // Start immediately on stride frame walk_1 when transitioning from idle (walk_0)
    this.boltAssistFramePos = prev === 'idle' && anim === 'walk' ? 1 : 0;
    this.boltAssistFrameElapsedMs = 0;
    this.boltAssistEventsFired = new Set();
  }

  private updateBoltAssist(dt: number) {
    if (!this.boltAssistActive || !this.sprites.bolt) return;
    const aiCfg = this.sprites.bolt.config.aiConfig;
    this.boltAssistTimer += dt;
    this.boltAssistPhaseTimer += dt;
    if (this.boltAssistDropThroughTimer > 0) {
      this.boltAssistDropThroughTimer = Math.max(0, this.boltAssistDropThroughTimer - dt);
    }
    if (this.boltAssistDecisionTimer > 0) {
      this.boltAssistDecisionTimer = Math.max(0, this.boltAssistDecisionTimer - dt);
    }
    if (this.boltAssistJumpCooldown > 0) {
      this.boltAssistJumpCooldown = Math.max(0, this.boltAssistJumpCooldown - dt);
    }
    if (this.boltAssistIdleScanTimer > 0) {
      this.boltAssistIdleScanTimer = Math.max(0, this.boltAssistIdleScanTimer - dt);
    }

    if (this.boltAssistTimer >= BOLT_ASSIST_DURATION_SEC) {
      this.spawnBoltEffect(
        'spark_blitz',
        this.boltAssistX,
        this.boltAssistY - 40,
        this.boltAssistDir === 1 ? 'right' : 'left',
        { x: 0, y: 0 },
        0.25,
      );
      this.boltAssistActive = false;
      this.boltAssistTimer = 0;
      this.emitHudSnapshot();
      return;
    }

    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const minX = 36;
    const maxX = Math.max(minX + 60, this.level.worldWidth - 36);
    const liveBoss = this.boss && this.boss.anim !== 'defeat' ? this.boss : null;
    let targetX: number | null = null;
    let targetY: number = groundY;
    if (liveBoss) {
      targetX = liveBoss.x;
      targetY = liveBoss.y;
    } else if (this.level.hazards.length > 0) {
      let nearestDist = 480;
      for (const h of this.level.hazards) {
        const d = Math.abs(h.x - this.px);
        if (d < nearestDist) {
          nearestDist = d;
          targetX = h.x;
          targetY = h.y;
        }
      }
    }

    const attackMoves: ReadonlyArray<{
      anim: BoltAnimName;
      duration: number;
      hitTime: number;
      bossDmg: number;
      hazardDmg: number;
      secondHitTime?: number;
      secondBossDmg?: number;
      secondHazardDmg?: number;
      blink?: boolean;
    }> = [
      { anim: 'thunder_blink', duration: 0.62, hitTime: 0.16, bossDmg: 6, hazardDmg: 24, blink: true },
      {
        anim: 'rapid_strike',
        duration: 0.64,
        hitTime: 0.16,
        bossDmg: 3,
        hazardDmg: 16,
        secondHitTime: 0.34,
        secondBossDmg: 4,
        secondHazardDmg: 18,
      },
    ];

    if (this.boltAssistState === 'attack') {
      const move = attackMoves[this.boltAssistAttackIndex % attackMoves.length];
      const facingStr: 'right' | 'left' = this.boltAssistDir === 1 ? 'right' : 'left';

      if (targetX === null && this.boltAssistPhaseTimer >= 0.24) {
        this.boltAssistState = 'follow';
        this.boltAssistPhaseTimer = 0;
        this.setBoltAssistAnim(this.boltAssistGrounded ? 'idle' : 'fall');
      } else {
        if (targetX !== null && !this.boltAssistAttackHitDone) {
          this.boltAssistDir = targetX >= this.boltAssistX ? 1 : -1;
        }
        if (!this.boltAssistAttackHitDone && this.boltAssistPhaseTimer >= move.hitTime) {
          this.boltAssistAttackHitDone = true;
          this.applyBoltAssistStrike(move.bossDmg, move.hazardDmg, Boolean(move.blink));
          if (move.blink) {
            this.spawnBoltEffect('thunderbolt', this.boltAssistX, this.boltAssistY, facingStr, { x: 40, y: 0 }, 0.26);
          } else {
            this.spawnBoltEffect('spark_blitz', this.boltAssistX + this.boltAssistDir * 44, this.boltAssistY - 52, facingStr, { x: 0, y: 0 }, 0.18);
          }
        }
        if (
          move.secondHitTime !== undefined &&
          !this.boltAssistSecondHitDone &&
          this.boltAssistPhaseTimer >= move.secondHitTime
        ) {
          this.boltAssistSecondHitDone = true;
          this.applyBoltAssistStrike(
            move.secondBossDmg ?? move.bossDmg,
            move.secondHazardDmg ?? move.hazardDmg,
            false,
          );
          this.spawnBoltEffect('lightning_arc', this.boltAssistX + this.boltAssistDir * 48, this.boltAssistY - 48, facingStr, { x: 0, y: 0 }, 0.18);
        }
        if (this.boltAssistPhaseTimer >= move.duration) {
          this.boltAssistAttackIndex = (this.boltAssistAttackIndex + 1) % attackMoves.length;
          this.boltAssistState = targetX !== null ? 'chase' : 'follow';
          this.boltAssistPhaseTimer = 0;
          this.boltAssistAttackHitDone = false;
          this.boltAssistSecondHitDone = false;
          this.setBoltAssistAnim(this.boltAssistGrounded ? 'idle' : 'fall');
        }
      }
    } else if (targetX !== null) {
      this.boltAssistState = 'chase';
      const dx = targetX - this.boltAssistX;
      const dist = Math.abs(dx);
      this.boltAssistDir = dx >= 0 ? 1 : -1;
      const facingStr: 'right' | 'left' = this.boltAssistDir === 1 ? 'right' : 'left';

      if (dist > 250 && this.boltAssistPhaseTimer >= 0.22) {
        const oldX = this.boltAssistX;
        const oldY = this.boltAssistY;
        this.spawnBoltEffect('lightning_trail', oldX, oldY - 52, facingStr, { x: 0, y: 0 }, 0.2);
        this.boltAssistX = Math.max(
          minX,
          Math.min(maxX, targetX - this.boltAssistDir * 68),
        );
        this.boltAssistY = targetY;
        this.boltAssistVy = 0;
        this.boltAssistGrounded = true;
        this.spawnLightningBolt(oldX, oldY - 54, this.boltAssistX, this.boltAssistY - 54, 0.2);
        this.spawnBoltEffect('spark_blitz', this.boltAssistX, this.boltAssistY - 44, facingStr, { x: 0, y: 0 }, 0.2);
        gameAudio.playArchmageCast('blink');
      } else if (dist > 82) {
        if (this.boltAssistGrounded) {
          const probeX = this.boltAssistX + this.boltAssistDir * 24;
          const hasFloorAhead =
            (this.level.bossSpawnY !== undefined && Math.abs(this.boltAssistY - groundY) <= 12) ||
            this.level.platforms.some((p) => {
              if (probeX < p.x - 4 || probeX > p.x + p.w + 4) return false;
              const sy = this.getBoltPlatformSurfaceYAt(p, probeX);
              return sy >= this.boltAssistY - 26 && sy <= this.boltAssistY + 46;
            });
          const shouldJumpUp = targetY < this.boltAssistY - 42 && dist < 210;
          const chasmAhead = !hasFloorAhead && dist > 90;
          if (this.boltAssistJumpCooldown <= 0 && (shouldJumpUp || chasmAhead)) {
            this.boltAssistVy = -655;
            this.boltAssistGrounded = false;
            this.boltAssistJumpCooldown = 0.36;
            this.setBoltAssistAnim('jump');
            this.spawnDustBurst(this.boltAssistX, this.boltAssistY - 2, 8, '#fef08a');
          } else {
            this.setBoltAssistAnim('run');
          }
        }
        this.boltAssistX = Math.max(
          minX,
          Math.min(maxX, this.boltAssistX + this.boltAssistDir * 370 * dt),
        );
      }

      if (Math.abs(targetX - this.boltAssistX) <= 84 && Math.abs(targetY - this.boltAssistY) <= 72) {
        const move = attackMoves[this.boltAssistAttackIndex % attackMoves.length];
        this.boltAssistState = 'attack';
        this.boltAssistPhaseTimer = 0;
        this.boltAssistAttackHitDone = false;
        this.boltAssistSecondHitDone = false;
        this.setBoltAssistAnim(move.anim);
      }
    } else {
      // Autonomous exploration / companion AI: thinks for itself, never mirrors player jumps or facing
      this.boltAssistState = 'follow';

      // Track Arif's grounded platform anchor rather than reacting to Arif's mid-air jumps
      if (this.grounded) {
        this.boltAssistPlayerAnchorX = this.px;
        this.boltAssistPlayerAnchorY = this.py;
      } else if (Math.abs(this.px - this.boltAssistPlayerAnchorX) > 125) {
        this.boltAssistPlayerAnchorX = this.px;
        const belowPlayer = this.findBoltLandingSurfaceBelow(this.px, this.py - 8);
        if (belowPlayer !== null) {
          this.boltAssistPlayerAnchorY = belowPlayer;
        }
      }

      const anchorX = this.boltAssistPlayerAnchorX;
      const anchorY = this.boltAssistPlayerAnchorY;
      const distFromAnchor = Math.abs(anchorX - this.boltAssistGoalX);
      const heightFromAnchor = Math.abs(anchorY - this.boltAssistGoalY);

      // Re-evaluate goal on independent AI cooldown (or if Arif actually moved far onto another island)
      if (this.boltAssistDecisionTimer <= 0 || distFromAnchor > 195 || heightFromAnchor > 96) {
        this.boltAssistDecisionTimer = 0.45 + Math.random() * 0.35;
        this.boltAssistFlankSide = this.boltAssistX >= anchorX ? 1 : -1;

        const candidates: Array<{ x: number; y: number; score: number }> = [];
        const currentPlat = this.boltAssistGrounded
          ? this.findBoltSupportPlatformAt(this.boltAssistX, this.boltAssistY, 14)
          : null;

        // 1. Stay on current footing if already within comfortable range of Arif's grounded platform
        if (
          currentPlat &&
          Math.abs(this.boltAssistX - anchorX) <= 145 &&
          Math.abs(this.boltAssistY - anchorY) <= 68
        ) {
          const pad = Math.min(22, currentPlat.w * 0.25);
          const safeX = Math.max(
            minX,
            Math.min(maxX, Math.max(currentPlat.x + pad, Math.min(currentPlat.x + currentPlat.w - pad, this.boltAssistX))),
          );
          candidates.push({
            x: safeX,
            y: this.getBoltPlatformSurfaceYAt(currentPlat, safeX),
            score: 88,
          });
        }

        // 2. Evaluate nearby platforms around Arif's anchor so Bolt picks smart flanking spots
        for (const p of this.level.platforms) {
          const pCenterX = p.x + p.w * 0.5;
          if (Math.abs(pCenterX - anchorX) > 260 && (anchorX < p.x - 160 || anchorX > p.x + p.w + 160)) {
            continue;
          }
          const pad = Math.min(22, p.w * 0.22);
          const pMinX = Math.max(minX, p.x + pad);
          const pMaxX = Math.min(maxX, p.x + p.w - pad);
          if (pMaxX < pMinX) continue;

          // Consider a spot flanking Arif at ~84px on Bolt's side, or platform center for small islands
          const rawSpot =
            anchorX >= pMinX - 40 && anchorX <= pMaxX + 40
              ? anchorX + this.boltAssistFlankSide * 86
              : pCenterX;
          const spotX = Math.max(pMinX, Math.min(pMaxX, rawSpot));
          const spotY = this.getBoltPlatformSurfaceYAt(p, spotX);

          const distToAnchorX = Math.abs(spotX - anchorX);
          const distToAnchorY = Math.abs(spotY - anchorY);
          if (distToAnchorY > 135) continue;

          let score = 60;
          if (distToAnchorX >= 68 && distToAnchorX <= 132) score += 26;
          else if (distToAnchorX < 42) score -= 18;
          else if (distToAnchorX > 180) score -= 20;

          if (distToAnchorY <= 24) score += 24;
          else if (distToAnchorY <= 84) score += 8;
          else score -= 18;

          // Slight preference for staying near current elevation to avoid hopping needlessly
          if (Math.abs(spotY - this.boltAssistY) <= 24) score += 12;
          // Small variety bonus for adjacent overlooking platforms in Kuil Mana
          if (spotY < anchorY - 20 && spotY >= anchorY - 82 && distToAnchorX <= 145) score += 10;

          candidates.push({ x: spotX, y: spotY, score: score + Math.random() * 6 });
        }

        if (candidates.length > 0) {
          candidates.sort((a, b) => b.score - a.score);
          this.boltAssistGoalX = candidates[0].x;
          this.boltAssistGoalY = candidates[0].y;
        } else {
          this.boltAssistGoalX = Math.max(
            minX,
            Math.min(maxX, anchorX + this.boltAssistFlankSide * Math.min(92, aiCfg.followDistancePx || 120)),
          );
          this.boltAssistGoalY = anchorY;
        }
      }

      const dx = this.boltAssistGoalX - this.boltAssistX;
      const dy = this.boltAssistGoalY - this.boltAssistY;
      const absDx = Math.abs(dx);

      // Hysteresis so Bolt walks smoothly through walk_0..walk_3 without jittering back to idle
      if (!this.boltAssistMoving) {
        if (absDx > 22) {
          this.boltAssistMoving = true;
        }
      } else if (absDx <= 8) {
        this.boltAssistMoving = false;
      }

      if (this.boltAssistMoving) {
        this.boltAssistDir = dx >= 0 ? 1 : -1;
        const useRun = absDx > 145 || Math.abs(this.px - this.boltAssistX) > 210;
        const speed = useRun ? 335 : absDx > 65 ? 235 : 210;
        const stepX = Math.min(absDx, speed * dt);
        this.boltAssistX = Math.max(
          minX,
          Math.min(maxX, this.boltAssistX + this.boltAssistDir * stepX),
        );
        if (this.boltAssistGrounded && this.boltAssistAnim !== 'land') {
          this.setBoltAssistAnim(useRun ? 'run' : 'walk');
        }
      } else {
        // Independent look behavior while idle: occasionally glance/scan instead of copying Arif's facing
        if (this.boltAssistIdleScanTimer <= 0) {
          this.boltAssistIdleScanTimer = 1.4 + Math.random() * 1.1;
          if (Math.abs(this.px - this.boltAssistX) > 48 && Math.random() < 0.72) {
            this.boltAssistDir = this.px >= this.boltAssistX ? 1 : -1;
          } else {
            this.boltAssistDir = this.boltAssistDir === 1 ? -1 : 1;
          }
        }
        if (this.boltAssistGrounded && this.boltAssistAnim !== 'land') {
          this.setBoltAssistAnim('idle');
        }
      }

      // Independent jumping / drop-through (driven ONLY by Bolt's own path, never copying Arif's jumps)
      if (this.boltAssistGrounded && this.boltAssistJumpCooldown <= 0) {
        const currentPlat = this.findBoltSupportPlatformAt(this.boltAssistX, this.boltAssistY, 14);
        const probeX = this.boltAssistX + this.boltAssistDir * 24;
        const hasFloorAhead =
          (this.level.bossSpawnY !== undefined && Math.abs(this.boltAssistY - groundY) <= 12) ||
          this.level.platforms.some((p) => {
            if (probeX < p.x - 4 || probeX > p.x + p.w + 4) return false;
            const sy = this.getBoltPlatformSurfaceYAt(p, probeX);
            return sy >= this.boltAssistY - 26 && sy <= this.boltAssistY + 46;
          });

        const chasmAhead = this.boltAssistMoving && !hasFloorAhead && absDx > 24;
        const needClimbGoal = dy < -38 && absDx < 155;

        if (chasmAhead || needClimbGoal) {
          this.boltAssistVy = -655;
          this.boltAssistGrounded = false;
          this.boltAssistJumpCooldown = 0.36;
          this.setBoltAssistAnim('jump');
          this.spawnDustBurst(this.boltAssistX, this.boltAssistY - 2, 8, '#fef08a');
        } else if (aiCfg.canDropThrough && currentPlat?.oneWay && dy > 42) {
          this.boltAssistDropThroughTimer = (aiCfg.dropThroughDurationMs ?? 260) / 1000;
          this.boltAssistGrounded = false;
          this.boltAssistVy = 80;
          this.setBoltAssistAnim('fall');
        }
      }

      // Stuck or very-far catch-up blink (land on Arif's grounded platform anchor, not mid-air)
      const movedAssist = Math.abs(this.boltAssistX - this.boltAssistLastX);
      if (movedAssist < 1.5 && (absDx > 85 || Math.abs(dy) > 75)) {
        this.boltAssistStuckTimer += dt;
      } else {
        this.boltAssistStuckTimer = 0;
      }
      this.boltAssistLastX = this.boltAssistX;

      const tooFarFromPlayer =
        this.grounded &&
        Math.hypot(this.px - this.boltAssistX, this.py - this.boltAssistY) > 370;
      if (tooFarFromPlayer || this.boltAssistStuckTimer > 0.78) {
        this.boltAssistStuckTimer = 0;
        const oldX = this.boltAssistX;
        const oldY = this.boltAssistY;
        const facingStr: 'right' | 'left' = this.boltAssistDir === 1 ? 'right' : 'left';
        const blinkX = Math.max(minX, Math.min(maxX, anchorX + this.boltAssistFlankSide * 78));
        const blinkPlatY = this.findBoltLandingSurfaceBelow(blinkX, anchorY - 14);
        this.spawnBoltEffect('lightning_trail', oldX, oldY - 46, facingStr, { x: 0, y: 0 }, 0.2);
        this.boltAssistX = blinkX;
        this.boltAssistY = blinkPlatY !== null && blinkPlatY - anchorY <= 90 ? blinkPlatY : anchorY;
        this.boltAssistVy = 0;
        this.boltAssistGrounded = true;
        this.boltAssistGoalX = this.boltAssistX;
        this.boltAssistGoalY = this.boltAssistY;
        this.boltAssistMoving = false;
        this.spawnLightningBolt(oldX, oldY - 54, this.boltAssistX, this.boltAssistY - 54, 0.2);
        this.spawnBoltEffect('spark_blitz', this.boltAssistX, this.boltAssistY - 44, facingStr, { x: 0, y: 0 }, 0.2);
        gameAudio.playArchmageCast('blink');
      }
    }

    // Platform & vertical physics for Bolt Assist (supports floating islands, stairs, ground, sanctuary)
    const wasAssistGrounded = this.boltAssistGrounded;
    if (this.boltAssistState !== 'attack') {
      if (!this.boltAssistGrounded) {
        const prevY = this.boltAssistY;
        this.boltAssistVy = Math.min(MAX_FALL_SPEED, this.boltAssistVy + GRAVITY * dt);
        this.boltAssistY += this.boltAssistVy * dt;

        if (this.boltAssistVy >= 0) {
          for (const p of this.level.platforms) {
            if (p.oneWay && this.boltAssistDropThroughTimer > 0) continue;
            if (this.boltAssistX < p.x - 8 || this.boltAssistX > p.x + p.w + 8) continue;
            const surfY = this.getBoltPlatformSurfaceYAt(p, this.boltAssistX);
            if (prevY <= surfY + 14 && this.boltAssistY >= surfY) {
              this.boltAssistY = surfY;
              this.boltAssistVy = 0;
              this.boltAssistGrounded = true;
              break;
            }
          }
          if (!this.boltAssistGrounded && this.level.bossSpawnY !== undefined && this.boltAssistY >= groundY) {
            this.boltAssistY = groundY;
            this.boltAssistVy = 0;
            this.boltAssistGrounded = true;
          }
        }

        // Recover with yellow lightning blink if Bolt fell into a chasm below islands
        if (this.boltAssistY > LOGICAL_HEIGHT + 70) {
          const oldX = this.boltAssistX;
          const oldY = this.boltAssistY;
          const facingStr: 'right' | 'left' = this.boltAssistDir === 1 ? 'right' : 'left';
          this.spawnBoltEffect('lightning_trail', oldX, oldY - 40, facingStr, { x: 0, y: 0 }, 0.2);
          this.boltAssistX = Math.max(minX, Math.min(maxX, this.px - (this.facing === 'right' ? 1 : -1) * 64));
          this.boltAssistY = this.py;
          this.boltAssistVy = 0;
          this.boltAssistGrounded = this.grounded;
          this.spawnLightningBolt(oldX, LOGICAL_HEIGHT - 20, this.boltAssistX, this.boltAssistY - 54, 0.2);
          this.spawnBoltEffect('spark_blitz', this.boltAssistX, this.boltAssistY - 44, facingStr, { x: 0, y: 0 }, 0.2);
          gameAudio.playArchmageCast('blink');
        }
      } else {
        const support = this.findBoltSupportPlatformAt(this.boltAssistX, this.boltAssistY, 14);
        if (support) {
          this.boltAssistY = this.getBoltPlatformSurfaceYAt(support, this.boltAssistX);
        } else if (this.level.bossSpawnY === undefined || Math.abs(this.boltAssistY - groundY) > 10) {
          this.boltAssistGrounded = false;
          this.setBoltAssistAnim('fall');
        }
      }
    }

    if (!wasAssistGrounded && this.boltAssistGrounded && this.boltAssistState !== 'attack') {
      const facingStr: 'right' | 'left' = this.boltAssistDir === 1 ? 'right' : 'left';
      this.spawnBoltEffect('ground_burst', this.boltAssistX, this.boltAssistY, facingStr, { x: 0, y: 0 }, 0.2);
      this.spawnDustBurst(this.boltAssistX, this.boltAssistY - 2, 7, '#cbe8b4');
      if (!this.boltAssistMoving) {
        this.setBoltAssistAnim('land');
      } else {
        this.setBoltAssistAnim(Math.abs(this.px - this.boltAssistX) > 135 ? 'run' : 'walk');
      }
    }

    // Advance active animation sequence (using jump/fall airborne poses when off ground)
    if (!this.boltAssistGrounded && this.boltAssistState !== 'attack') {
      if (this.boltAssistVy < 0) {
        if (this.boltAssistAnim !== 'jump') this.setBoltAssistAnim('jump');
        this.boltAssistFramePos = this.getBoltJumpFrameForVy(this.boltAssistVy);
        this.boltAssistFrameElapsedMs = 0;
      } else {
        if (this.boltAssistAnim !== 'fall') this.setBoltAssistAnim('fall');
        const next = this.advanceBoltFrame('fall', this.boltAssistFramePos, this.boltAssistFrameElapsedMs, dt);
        this.boltAssistFramePos = next.framePos;
        this.boltAssistFrameElapsedMs = next.elapsedMs;
      }
    } else {
      const next = this.advanceBoltFrame(
        this.boltAssistAnim,
        this.boltAssistFramePos,
        this.boltAssistFrameElapsedMs,
        dt,
      );
      this.boltAssistFramePos = next.framePos;
      this.boltAssistFrameElapsedMs = next.elapsedMs;
      if (next.finished && this.boltAssistAnim === 'land') {
        this.setBoltAssistAnim(this.boltAssistMoving ? 'walk' : next.nextAnim ?? 'idle');
      }
    }
  }

  private updateSkyWarnings(dt: number) {
    if (this.gameState !== 'PLAYING' || this.skyWarnings.length === 0) return;
    for (let i = this.skyWarnings.length - 1; i >= 0; i--) {
      const w = this.skyWarnings[i];
      w.timer -= dt;
      if (w.timer <= 0) {
        const projKind: BossProjectileEntity['kind'] =
          w.kind === 'meteor'
            ? 'meteor_shard'
            : w.kind === 'lightning'
              ? 'lightning_bolt'
              : w.kind === 'abyss'
                ? 'abyss_shard'
                : 'sky_shard';
        const burstCol =
          w.kind === 'meteor'
            ? '#f97316'
            : w.kind === 'lightning'
              ? '#facc15'
              : w.kind === 'abyss'
                ? '#a855f7'
                : '#f472b6';
        this.bossProjectiles.push({
          id: this.nextProjectileId++,
          kind: projKind,
          x: w.x,
          y: -18,
          vx: 0,
          vy: w.kind === 'lightning' ? 680 : 440,
          gravity: w.kind === 'lightning' ? 0 : 220,
          dir: 1,
          age: 0,
        });
        this.spawnDustBurst(w.x, 12, 8, burstCol);
        this.skyWarnings.splice(i, 1);
      }
    }
  }

  private updateBossProjectiles(dt: number) {
    if (this.gameState !== 'PLAYING' || this.bossProjectiles.length === 0) return;

    const cfg = this.sprites.golem.config;
    const activeW = this.crouching ? CROUCH_W : STAND_W;
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const pLeft = this.px - activeW / 2;
    const pRight = this.px + activeW / 2;
    const pTop = this.py - activeH;
    const pBottom = this.py;
    const arenaGroundY =
      this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;

    for (let i = this.bossProjectiles.length - 1; i >= 0; i--) {
      const proj = this.bossProjectiles[i];
      proj.age = (proj.age ?? 0) + dt;
      proj.x += proj.vx * dt;
      proj.vy += proj.gravity * dt;
      proj.y += proj.vy * dt;

      let hitRect: { left: number; top: number; right: number; bottom: number };
      if (proj.kind === 'laser' || proj.kind === 'boulder') {
        const pCfg = cfg.projectiles[proj.kind];
        hitRect = this.getScaledBossBox(proj.x, proj.y, proj.dir, pCfg.hitbox);
      } else if (proj.kind === 'spectral_wave') {
        const fbScale = this.getFinalBossScale();
        const efDef = this.sprites.finalBoss?.config.effects.frames[0];
        const w = (efDef?.width ?? 152) * fbScale;
        const h = (efDef?.height ?? 129) * fbScale * 0.62;
        hitRect = {
          left: proj.x - w * 0.42,
          top: proj.y - h * 0.5,
          right: proj.x + w * 0.42,
          bottom: proj.y + h * 0.5,
        };
      } else if (
        proj.kind === 'sky_shard' ||
        proj.kind === 'meteor_shard' ||
        proj.kind === 'abyss_shard'
      ) {
        hitRect = { left: proj.x - 10, top: proj.y - 18, right: proj.x + 10, bottom: proj.y + 18 };
      } else if (proj.kind === 'lightning_bolt') {
        hitRect = { left: proj.x - 8, top: proj.y - 34, right: proj.x + 8, bottom: proj.y + 34 };
      } else if (proj.kind === 'frost_wave' || proj.kind === 'volt_wave') {
        hitRect = { left: proj.x - 12, top: proj.y - 22, right: proj.x + 12, bottom: proj.y + 22 };
      } else if (proj.kind === 'scythe_wave') {
        hitRect = { left: proj.x - 12, top: proj.y - 30, right: proj.x + 12, bottom: proj.y + 30 };
      } else {
        hitRect = { left: proj.x - 10, top: proj.y - 10, right: proj.x + 10, bottom: proj.y + 10 };
      }

      // Hit player
      if (
        pRight > hitRect.left &&
        pLeft < hitRect.right &&
        pBottom > hitRect.top &&
        pTop < hitRect.bottom
      ) {
        if (this.invulnTimer <= 0) {
          const dmg =
            proj.damage ??
            (proj.kind === 'boulder' ||
            proj.kind === 'sky_shard' ||
            proj.kind === 'meteor_shard' ||
            proj.kind === 'lightning_bolt' ||
            proj.kind === 'abyss_shard'
              ? 25
              : 20);
          this.applyDamage(dmg, false, proj.dir);
        }
        const burstCol =
          proj.kind === 'spectral_wave'
            ? '#2dd4bf'
            : proj.kind === 'sky_shard' || proj.kind === 'arcane_orb' || proj.kind === 'scythe_wave'
              ? '#e879f9'
              : proj.kind === 'ember_fireball' || proj.kind === 'meteor_shard'
                ? '#f97316'
                : proj.kind === 'lightning_bolt' || proj.kind === 'volt_wave'
                  ? '#facc15'
                  : proj.kind === 'abyss_shard' || proj.kind === 'soul_orb'
                    ? '#a855f7'
                    : proj.kind === 'laser' || proj.kind === 'frost_wave' || proj.kind === 'volt_orb'
                      ? '#67e8f9'
                      : '#a8a29e';
        this.spawnDustBurst(proj.x, proj.y, 12, burstCol);
        this.bossProjectiles.splice(i, 1);
        continue;
      }

      // Falling sky projectiles / boulders impact arena ground
      if (
        (proj.kind === 'boulder' ||
          proj.kind === 'sky_shard' ||
          proj.kind === 'meteor_shard' ||
          proj.kind === 'lightning_bolt' ||
          proj.kind === 'abyss_shard') &&
        hitRect.bottom >= arenaGroundY
      ) {
        gameAudio.playLand();
        const groundBurstCol =
          proj.kind === 'meteor_shard'
            ? '#f97316'
            : proj.kind === 'lightning_bolt'
              ? '#facc15'
              : proj.kind === 'abyss_shard'
                ? '#a855f7'
                : proj.kind === 'sky_shard'
                  ? '#f472b6'
                  : '#a8a29e';
        this.spawnDustBurst(proj.x, arenaGroundY - 4, 12, groundBurstCol);
        this.bossProjectiles.splice(i, 1);
        continue;
      }

      // World boundary cleanup
      if (
        (proj.age ?? 0) > 6 ||
        proj.x < -140 ||
        proj.x > this.level.worldWidth + 140 ||
        proj.y > LOGICAL_HEIGHT + 120
      ) {
        this.bossProjectiles.splice(i, 1);
      }
    }
  }

  private fireEnemyAttack(h: Hazard) {
    const dir: 1 | -1 = this.px >= h.x ? 1 : -1;
    const spawnX = h.x + dir * (h.radius + 4);
    const spawnY = h.y - 2;

    if (h.kind === 'ember_imp') {
      const targetY = this.py - (this.crouching ? CROUCH_H * 0.5 : STAND_H * 0.48);
      const dx = Math.max(60, Math.abs(this.px - spawnX));
      const speed = 245;
      const travelTime = dx / speed;
      const vy = Math.max(-110, Math.min(110, (targetY - spawnY) / Math.max(0.25, travelTime)));
      this.enemyProjectiles.push({
        id: this.nextProjectileId++,
        kind: 'ember_bolt',
        x: spawnX,
        y: spawnY,
        vx: dir * speed,
        vy,
        gravity: 0,
        radius: 7,
        damage: 15,
        dir,
        age: 0,
      });
      gameAudio.playEnemyShoot('ember_bolt');
      this.spawnDustBurst(spawnX, spawnY, 6, '#fb923c');
    } else if (h.kind === 'iron_guardian') {
      this.enemyProjectiles.push({
        id: this.nextProjectileId++,
        kind: 'iron_orb',
        x: spawnX,
        y: spawnY - 8,
        vx: dir * 195,
        vy: -245,
        gravity: 560,
        radius: 9,
        damage: 22,
        dir,
        age: 0,
      });
      gameAudio.playEnemyShoot('iron_orb');
      this.spawnDustBurst(spawnX, spawnY - 8, 8, '#fbbf24');
    } else if (h.kind === 'frost_knight') {
      const speeds = [-36, 26];
      for (const vy of speeds) {
        this.enemyProjectiles.push({
          id: this.nextProjectileId++,
          kind: 'frost_shard',
          x: spawnX,
          y: spawnY,
          vx: dir * 230,
          vy,
          gravity: 0,
          radius: 8,
          damage: 20,
          dir,
          age: 0,
        });
      }
      gameAudio.playEnemyShoot('frost_shard');
      this.spawnDustBurst(spawnX, spawnY, 10, '#67e8f9');
    }
  }

  private updateEnemyProjectiles(dt: number) {
    if (this.gameState !== 'PLAYING' || this.enemyProjectiles.length === 0) return;

    const activeW = this.crouching ? CROUCH_W : STAND_W;
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const pLeft = this.px - activeW / 2;
    const pRight = this.px + activeW / 2;
    const pTop = this.py - activeH;
    const pBottom = this.py;

    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const proj = this.enemyProjectiles[i];
      proj.age += dt;
      proj.x += proj.vx * dt;
      proj.vy += proj.gravity * dt;
      proj.y += proj.vy * dt;

      // Hit player (AABB vs circle)
      const closestX = Math.max(pLeft, Math.min(proj.x, pRight));
      const closestY = Math.max(pTop, Math.min(proj.y, pBottom));
      const dx = proj.x - closestX;
      const dy = proj.y - closestY;
      if (dx * dx + dy * dy <= proj.radius * proj.radius) {
        if (this.invulnTimer <= 0) {
          this.applyDamage(proj.damage, false, proj.dir);
        }
        const burstColor =
          proj.kind === 'frost_shard'
            ? '#67e8f9'
            : proj.kind === 'iron_orb'
              ? '#fbbf24'
              : '#fb923c';
        this.spawnDustBurst(proj.x, proj.y, 10, burstColor);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      // Impact solid non-oneWay terrain/walls
      let hitSolid = false;
      for (const p of this.level.platforms) {
        if (p.oneWay) continue;
        if (
          proj.x + proj.radius >= p.x &&
          proj.x - proj.radius <= p.x + p.w &&
          proj.y + proj.radius >= p.y &&
          proj.y - proj.radius <= p.y + p.h
        ) {
          hitSolid = true;
          break;
        }
      }
      if (hitSolid) {
        const sparkColor =
          proj.kind === 'frost_shard'
            ? '#7dd3fc'
            : proj.kind === 'iron_orb'
              ? '#f59e0b'
              : '#fb923c';
        this.spawnDustBurst(proj.x, proj.y, 8, sparkColor);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (
        proj.age > 4 ||
        proj.x < -120 ||
        proj.x > this.level.worldWidth + 120 ||
        proj.y > LOGICAL_HEIGHT + 120
      ) {
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  private applyDamage(amount: number, respawnAtCheckpoint: boolean, knockDir = -1) {
    if (this.finalAttackActive || this.iceRainActive || this.trainingMode) {
      return;
    }
    if (this.shieldTimer > 0) {
      this.invulnTimer = Math.max(this.invulnTimer, 0.55);
      this.shieldFlashTimer = 0.25;
      this.hitstopTimer = 0.03;
      this.triggerShake(0.14, 4);
      gameAudio.playShieldBlock();
      this.spawnDustBurst(this.px, this.py - 56, 18, '#5eead4');
      if (respawnAtCheckpoint) {
        this.px = this.spawnX;
        this.py = this.spawnY;
        this.vx = 0;
        this.vy = 0;
      } else {
        this.vx = knockDir * 150;
        this.vy = -170;
        this.grounded = false;
      }
      this.emitHudSnapshot();
      return;
    }

    this.energy = Math.max(0, this.energy - amount);
    this.invulnTimer = 1.25;
    this.hitstopTimer = 0.045;
    this.triggerShake(0.24, 6);
    gameAudio.playHurt();
    this.spawnDustBurst(this.px, this.py - 45, 14, '#ff7357');

    if (this.energy <= 0) {
      this.gameState = 'GAME_OVER';
      this.syncBgmMode();
      this.emitHudSnapshot();
      this.callbacks.onStateChange('GAME_OVER');
      return;
    }

    if (respawnAtCheckpoint) {
      this.px = this.spawnX;
      this.py = this.spawnY;
      this.vx = 0;
      this.vy = 0;
    } else {
      this.vx = knockDir * 220;
      this.vy = -280;
      this.grounded = false;
    }
    this.emitHudSnapshot();
  }

  private spawnDustBurst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 40 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: Math.random() > 0.5 ? 4 : 3,
        color,
        gravity: 280,
      });
    }
  }

  private spawnCrystalShatterBurst(cx: number, cy: number, count: number) {
    const palette = ['#67e8f9', '#e879f9', '#c084fc', '#fef08a', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 95 + Math.random() * 245;
      const maxLife = 0.5 + Math.random() * 0.45;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 18,
        y: cy + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        life: maxLife,
        maxLife,
        size: Math.random() > 0.6 ? 6 : Math.random() > 0.3 ? 5 : 4,
        color: palette[i % palette.length],
        gravity: 340,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].timer -= dt;
      if (this.lightningBolts[i].timer <= 0) {
        this.lightningBolts.splice(i, 1);
      }
    }
  }

  private spawnLightningBolt(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    duration = 0.2,
  ) {
    this.lightningBolts.push({
      x1,
      y1,
      x2,
      y2,
      timer: duration,
      maxTimer: duration,
      seed: Math.random() * 1000,
    });
  }

  private drawLightningBolts(ctx: CanvasRenderingContext2D) {
    if (this.lightningBolts.length === 0) return;
    ctx.save();
    for (const b of this.lightningBolts) {
      const alpha = Math.max(0, Math.min(1, b.timer / b.maxTimer));
      const segments = 6;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const bx = b.x1 + (b.x2 - b.x1) * t;
        const by = b.y1 + (b.y2 - b.y1) * t;
        const jitter =
          i === 0 || i === segments
            ? 0
            : Math.sin(b.seed + i * 19.3 + this.simTime * 60) * 18;
        const dx = b.x2 - b.x1;
        const dy = b.y2 - b.y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        pts.push({ x: Math.round(bx + nx * jitter - this.camX), y: Math.round(by + ny * jitter) });
      }
      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // Solid sky backdrop ensures zero exposed edges during extreme zoom-out or camera shake
    ctx.fillStyle = this.art.theme.skyBands[0];
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0 && this.shakeDuration > 0) {
      const decay = Math.min(1, this.shakeTimer / this.shakeDuration);
      shakeX = Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude * decay);
      shakeY = Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude * decay);
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Apply cinematic camera zoom (focuses on player during charge-up, widens toward arena center on release)
    if (Math.abs(this.camZoom - 1) > 0.001) {
      const playerSx = Math.max(this.viewW * 0.18, Math.min(this.viewW * 0.82, this.px - this.camX));
      const playerSy = Math.max(
        this.viewH * 0.28,
        Math.min(this.viewH * 0.82, this.py - 72 + this.worldOffsetY),
      );
      const zoomInMix = this.camZoom >= 1 ? 1 : Math.max(0, (this.camZoom - 0.85) / 0.15);
      const focusX = this.viewW * 0.5 + (playerSx - this.viewW * 0.5) * zoomInMix;
      const focusY = this.viewH * 0.55 + (playerSy - this.viewH * 0.55) * zoomInMix;
      ctx.translate(focusX, focusY);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-focusX, -focusY);
    }

    // 1. Sky, Clouds, Floating Islands, Far & Mid Rolling Hills
    drawSkyAndParallax(
      ctx,
      this.art,
      this.camX,
      this.worldOffsetY,
      this.viewW,
      this.viewH,
      this.simTime,
      this.level.layoutSeed ?? 0,
    );

    // World Space (offset vertically on tall portrait viewports so ground sits comfortably above controls)
    ctx.save();
    ctx.translate(0, this.worldOffsetY);

    // Extend boss arena ground edges subtly during camera zoom-out so grass & soil cover full viewport width
    if (this.level.isBossLevel && this.camZoom < 0.99) {
      const arenaGround = this.level.platforms[0];
      if (arenaGround) {
        drawPlatform(ctx, { ...arenaGround, id: 'arena_ext_l', x: -360, w: 360 }, this.camX, this.art.theme);
        drawPlatform(
          ctx,
          { ...arenaGround, id: 'arena_ext_r', x: this.level.worldWidth, w: 360 },
          this.camX,
          this.art.theme,
        );
      }
    }

    // 2. World Props (giant weeping willow trees, stone statues, monoliths, Sanctuary Altar)
    for (const prop of this.level.props) {
      const sx = prop.x - this.camX;
      if (sx > -520 && sx < this.viewW + 520) {
        drawWorldProp(ctx, this.art, prop, this.camX);
      }
    }

    // 3. Platforms & Stone Stairs & Low Archways
    for (const plat of this.level.platforms) {
      if (plat.x + plat.w >= this.camX - 320 && plat.x <= this.camX + this.viewW + 320) {
        drawPlatform(ctx, plat, this.camX, this.art.theme);
      }
    }

    // 4. Pixel Flowers along grass tops
    drawFlowers(ctx, this.level.flowers, this.camX, this.simTime, this.art.theme);

    // 5. Checkpoints glow runes
    for (const cp of this.level.checkpoints) {
      const sx = Math.round(cp.x - this.camX);
      if (sx > -320 && sx < this.viewW + 320) {
        ctx.fillStyle = cp.activated ? '#5ce1ff' : '#858ca3';
        ctx.fillRect(sx - 5, Math.round(cp.y - 84), 10, 12);
      }
    }

    // 5b. Animated Finish Portal Beacon at Sanctuary Altar
    const goalSx = Math.round(this.level.goalX - this.camX);
    if (goalSx > -320 && goalSx < this.viewW + 320) {
      const pulse = 0.22 + Math.sin(this.simTime * 4) * 0.08;
      ctx.fillStyle = `rgba(92, 208, 255, ${pulse})`;
      ctx.fillRect(goalSx - 14, Math.round(this.level.goalY - 260), 28, 175);
      const orbBob = Math.round(Math.sin(this.simTime * 3.5) * 4);
      ctx.fillStyle = '#ffd95e';
      ctx.fillRect(goalSx - 6, Math.round(this.level.goalY - 224 + orbBob), 12, 12);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(goalSx - 3, Math.round(this.level.goalY - 221 + orbBob), 6, 6);
    }

    // 6. Collectibles, Mana Orbs & Hazards
    for (const c of this.level.collectibles) {
      if (c.x > this.camX - 320 && c.x < this.camX + this.viewW + 320) {
        drawCollectible(ctx, c, this.camX, this.simTime);
      }
    }
    for (const orb of this.manaOrbs) {
      if (orb.x > this.camX - 120 && orb.x < this.camX + this.viewW + 120) {
        drawManaOrb(ctx, orb, this.camX, this.simTime);
      }
    }
    for (const h of this.level.hazards) {
      if (h.x > this.camX - 320 && h.x < this.camX + this.viewW + 320) {
        drawHazard(ctx, h, this.camX, this.simTime);
      }
    }

    // 6b. Boss (Stone Golem or Crystal Archmage) & Sky Crystal Rain Warnings
    for (const warn of this.skyWarnings) {
      drawSkyWarning(ctx, warn, this.camX, this.simTime);
    }
    this.drawBoss(ctx);
    this.drawHomeCrystal(ctx);
    this.drawBoltAssist(ctx);
    this.drawBoltCompanion(ctx);
    this.drawBoltEffects(ctx);
    this.drawLightningBolts(ctx);

    // 7. Player Sprite (exact pivot placement + horizontal flip around pivot)
    this.drawPlayer(ctx);
    this.drawIceEffects(ctx);
    this.drawIceRain(ctx);

    // 7b. Fireball Projectiles, Boss Projectiles, Enemy Projectiles & Explosions
    this.drawProjectiles(ctx);
    this.drawBossProjectiles(ctx);
    for (const proj of this.enemyProjectiles) {
      if (proj.x > this.camX - 120 && proj.x < this.camX + this.viewW + 120) {
        drawEnemyProjectile(ctx, proj, this.camX, this.simTime);
      }
    }

    // 8. Pixel Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - this.camX), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 9. Foreground Canopy Silhouettes (anchored to top viewport corners)
    drawForegroundFraming(ctx, this.art, this.viewW, this.camX);

    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D) {
    const cfg = this.sprites.attack.config;
    const scale = cfg.skala * PLAYER_SCALE;

    // Fireballs (bolaApi)
    const fbW = Math.round(cfg.bolaApi.lebarFrame * scale);
    const fbH = Math.round(cfg.bolaApi.tinggiFrame * scale);
    const fbPivX = Math.round(cfg.bolaApi.pivot[0] * scale);
    const fbPivY = Math.round(cfg.bolaApi.pivot[1] * scale);

    for (const fb of this.fireballs) {
      const frameCanvas = this.sprites.attack.bolaApiFrames[fb.frameIndex];
      if (!frameCanvas) continue;
      const sx = Math.round(fb.x - this.camX);
      const sy = Math.round(fb.y);

      ctx.save();
      ctx.translate(sx, sy);
      if (fb.dir === -1) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(frameCanvas, -fbPivX, -fbPivY, fbW, fbH);
      ctx.restore();

      if (this.debugOpts.showPivot) {
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(sx - 6, sy - 1, 12, 2);
        ctx.fillRect(sx - 1, sy - 6, 2, 12);
      }
    }

    // Explosions (ledakan)
    const exW = Math.round(cfg.ledakan.lebarFrame * scale);
    const exH = Math.round(cfg.ledakan.tinggiFrame * scale);
    const exPivX = Math.round(cfg.ledakan.pivot[0] * scale);
    const exPivY = Math.round(cfg.ledakan.pivot[1] * scale);

    for (const ex of this.explosions) {
      const frameCanvas = this.sprites.attack.ledakanFrames[ex.frameIndex];
      if (!frameCanvas) continue;
      const sx = Math.round(ex.x - this.camX);
      const sy = Math.round(ex.y);

      ctx.save();
      ctx.translate(sx, sy);
      if (ex.dir === -1) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(frameCanvas, -exPivX, -exPivY, exW, exH);
      ctx.restore();
    }
  }

  private drawBoss(ctx: CanvasRenderingContext2D) {
    const boss = this.boss;
    if (!boss) return;

    if (boss.kind === 'final_boss') {
      this.drawFinalBoss(ctx, boss);
      return;
    }
    if (boss.kind === 'bolt') {
      this.drawBoltSprite(
        ctx,
        boss.x,
        boss.y,
        boss.facing,
        boss.boltAnim ?? (boss.anim === 'defeat' ? 'defeat' : 'idle'),
        boss.boltFramePos ?? 0,
        boss.hurtFlashTimer,
        boss.chilledTimer,
        boss.teleportFlash,
        boss.anim === 'defeat',
      );
      if (this.debugOpts.showHitbox) {
        const hurt = this.getBossHurtRect(boss);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(
          Math.round(hurt.left - this.camX),
          Math.round(hurt.top),
          Math.round(hurt.width),
          Math.round(hurt.height),
        );
      }
      return;
    }

    if (boss.kind !== 'stone_golem') {
      const arenaGroundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
      const renderState = {
        x: boss.x,
        y: boss.y,
        facing: boss.facing,
        anim: boss.anim,
        hp: boss.hp,
        maxHp: boss.maxHp,
        hurtFlashTimer: boss.hurtFlashTimer,
        chilledTimer: boss.chilledTimer,
        teleportFlash: boss.teleportFlash,
        castKind: boss.castKind,
        defeatTimer: boss.defeatHoldTimer,
      };
      if (boss.kind === 'ember_wyvern') {
        drawEmberWyvernBoss(ctx, renderState, this.camX, arenaGroundY, this.simTime);
      } else if (boss.kind === 'storm_colossus') {
        drawStormColossusBoss(ctx, renderState, this.camX, arenaGroundY, this.simTime);
      } else if (boss.kind === 'shadow_reaper') {
        drawShadowReaperBoss(ctx, renderState, this.camX, arenaGroundY, this.simTime);
      } else {
        drawCrystalArchmageBoss(ctx, renderState, this.camX, arenaGroundY, this.simTime);
      }
      if (this.debugOpts.showHitbox) {
        const hurt = this.getBossHurtRect(boss);
        ctx.strokeStyle =
          boss.kind === 'ember_wyvern'
            ? '#f97316'
            : boss.kind === 'storm_colossus'
              ? '#facc15'
              : '#c084fc';
        ctx.lineWidth = 2;
        ctx.strokeRect(
          Math.round(hurt.left - this.camX),
          Math.round(hurt.top),
          Math.round(hurt.width),
          Math.round(hurt.height),
        );
      }
      return;
    }

    const cfg = this.sprites.golem.config;
    const animDef = cfg.animations[boss.anim];
    const spriteIdx = animDef.frames[Math.min(animDef.frames.length - 1, boss.framePos)] ?? 0;
    const frameCanvas = this.sprites.golem.frames[spriteIdx];
    if (!frameCanvas) return;

    const pivX = Math.round(cfg.meta.pivot[0] * GOLEM_SCALE);
    const pivY = Math.round(cfg.meta.pivot[1] * GOLEM_SCALE);
    const drawW = Math.round(cfg.meta.frameWidth * GOLEM_SCALE);
    const drawH = Math.round(cfg.meta.frameHeight * GOLEM_SCALE);

    const sx = Math.round(boss.x - this.camX);
    const sy = Math.round(boss.y);

    // Heavy boss shadow directly under pivot
    ctx.fillStyle = boss.anim === 'defeat' ? 'rgba(18, 28, 22, 0.25)' : 'rgba(18, 28, 22, 0.42)';
    ctx.fillRect(sx - 56, sy - 4, 112, 8);

    ctx.save();
    ctx.translate(sx, sy);
    if (boss.facing === 'left') {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);

    // Crisp damage flash or chilled frost aura
    if (boss.hurtFlashTimer > 0 && Math.floor(boss.hurtFlashTimer * 30) % 2 === 0) {
      ctx.globalAlpha = 0.5;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);
    }
    ctx.restore();

    if (boss.chilledTimer > 0 && boss.anim !== 'defeat') {
      const tw = Math.floor(this.simTime * 10) % 2 === 0;
      ctx.fillStyle = tw ? '#e0f2fe' : '#38bdf8';
      ctx.fillRect(sx - 42, sy - 96, 6, 6);
      ctx.fillRect(sx + 36, sy - 74, 6, 6);
    }

    if (this.debugOpts.showHitbox) {
      const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
      const hurt = this.getScaledBossBox(boss.x, boss.y, dir, cfg.hurtbox);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        Math.round(hurt.left - this.camX),
        Math.round(hurt.top),
        Math.round(hurt.width),
        Math.round(hurt.height),
      );
    }
  }

  private drawBoltSprite(
    ctx: CanvasRenderingContext2D,
    worldX: number,
    worldY: number,
    facing: 'right' | 'left',
    animName: BoltAnimName,
    framePos: number,
    hurtFlashTimer = 0,
    chilledTimer = 0,
    teleportFlash = 0,
    defeated = false,
  ) {
    const boltAssets = this.sprites.bolt;
    if (!boltAssets) return;
    const seqName = this.resolveBoltSeqName(animName);
    const seqDef = boltAssets.config.character.sequences[seqName];
    const frameIdx = this.resolveBoltCharacterFrameIndex(animName, framePos);
    const frameCanvas = boltAssets.characterFrames[frameIdx];
    if (!frameCanvas) return;

    const cfg = boltAssets.config.character;
    const scale = this.getBoltScale();
    const pivX = Math.round(cfg.pivot[0] * scale);
    const pivY = Math.round(cfg.pivot[1] * scale);
    const drawW = Math.round(cfg.frameWidth * scale);
    const drawH = Math.round(cfg.frameHeight * scale);
    // Apply lightweight procedural bob for idle sequence (bobPx, periodMs)
    const bobPx =
      seqDef?.procedural && seqDef.procedural.periodMs > 0
        ? Math.sin((this.simTime * 1000 * Math.PI * 2) / seqDef.procedural.periodMs) *
          seqDef.procedural.bobPx *
          scale
        : 0;
    const sx = Math.round(worldX - this.camX);
    const sy = Math.round(worldY + bobPx);

    // Ground contact shadow only (no translucent aura boxes)
    ctx.fillStyle = defeated ? 'rgba(18, 28, 22, 0.25)' : 'rgba(18, 28, 22, 0.36)';
    ctx.fillRect(sx - 28, Math.round(worldY) - 4, 56, 6);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(sx, sy);
    if (facing === 'left') {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);
    if (teleportFlash > 0) {
      ctx.globalAlpha = Math.min(0.45, teleportFlash * 1.8);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (hurtFlashTimer > 0 && Math.floor(hurtFlashTimer * 30) % 2 === 0) {
      ctx.globalAlpha = 0.55;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);
    }
    ctx.restore();

    if (chilledTimer > 0 && !defeated) {
      const tw = Math.floor(this.simTime * 10) % 2 === 0;
      ctx.fillStyle = tw ? '#e0f2fe' : '#38bdf8';
      ctx.fillRect(sx - 24, sy - 92, 5, 5);
      ctx.fillRect(sx + 20, sy - 68, 5, 5);
    }
  }

  private updateFinalBoss(dt: number, boss: BossState) {
    const fb = this.sprites.finalBoss;
    if (!fb) return;
    const cfg = fb.config;
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const arenaMin = Math.max(110, this.level.arenaMinX ?? 110);
    const arenaMax = Math.min(this.level.worldWidth - 110, this.level.arenaMaxX ?? this.level.worldWidth - 110);
    const scale = this.getFinalBossScale();
    const minFlyY = groundY - 120;
    const maxFlyY = groundY - 6;

    if (boss.staggerCooldown > 0) {
      boss.staggerCooldown = Math.max(0, boss.staggerCooldown - dt);
    }

    // Tick per-attack hitCooldownMs map
    if (!boss.finalHitCooldowns) boss.finalHitCooldowns = {};
    for (const k of Object.keys(boss.finalHitCooldowns)) {
      const nextVal = boss.finalHitCooldowns[k] - dt * 1000;
      if (nextVal <= 0) delete boss.finalHitCooldowns[k];
      else boss.finalHitCooldowns[k] = nextVal;
    }

    // Tick spawned sprite effects (e.g. spectral_blades flash on release)
    if (boss.finalActiveEffects && boss.finalActiveEffects.length > 0) {
      for (let i = boss.finalActiveEffects.length - 1; i >= 0; i--) {
        const ef = boss.finalActiveEffects[i];
        ef.timer -= dt;
        if (ef.timer <= 0) {
          boss.finalActiveEffects.splice(i, 1);
        }
      }
    }

    const anim: FinalBossAnimName = boss.finalAnim ?? 'idle';
    const seqDef = cfg.character.sequences[anim] ?? cfg.character.sequences.idle;
    const phaseKey = (boss.finalPhase ?? 1) === 2 ? 'fase2' : 'fase1';
    const phaseCfg = cfg.phasesConfig[phaseKey];
    const chillMult = boss.chilledTimer > 0 ? 0.72 : 1.0;
    const speedMult =
      anim === 'phase2' || anim === 'defeat' || anim === 'stagger' || anim === 'teleport'
        ? 1.0
        : phaseCfg.speedMultiplier * chillMult;

    // Flight altitude control: flies smoothly across low, mid, and high air bands; swoops during scythe; descends on defeat
    let desiredY = boss.archTargetY || groundY - 72;
    let flySpeedY = (boss.finalPhase === 2 ? 195 : 145) * chillMult;
    if (anim === 'defeat') {
      desiredY = groundY;
      flySpeedY = 230;
    } else if (anim === 'phase2') {
      desiredY = groundY - 92;
      flySpeedY = 240;
    } else if (anim === 'scythe') {
      // Swoop down/up to match Arif's elevation for aggressive aerial & platform slashes
      desiredY = Math.max(minFlyY, Math.min(maxFlyY, this.py + 8));
      flySpeedY = (boss.finalPhase === 2 ? 330 : 250) * chillMult;
      const swoopDir = this.px >= boss.x ? 1 : -1;
      const distToArif = Math.abs(this.px - boss.x);
      if (distToArif > 110 && (boss.finalSeqIndex ?? 0) <= 1) {
        boss.x = Math.max(
          arenaMin + 60,
          Math.min(arenaMax - 60, boss.x + swoopDir * (boss.finalPhase === 2 ? 185 : 135) * chillMult * dt),
        );
      }
    } else {
      desiredY = Math.max(minFlyY, Math.min(maxFlyY, desiredY));
    }

    const hoverAmp = anim === 'idle' || anim === 'advance' || anim === 'special' ? 7 : 0;
    const targetWithBob =
      anim === 'defeat'
        ? groundY
        : Math.max(minFlyY - 6, Math.min(groundY - 2, desiredY + Math.sin(this.simTime * 3.1) * hoverAmp));
    const dyFlight = targetWithBob - boss.y;
    boss.y += Math.sign(dyFlight) * Math.min(Math.abs(dyFlight), flySpeedY * dt);

    // Subtle wing-draft pixel particles while hovering in flight
    if (anim !== 'defeat' && boss.y < groundY - 28 && Math.random() < dt * 7) {
      this.spawnDustBurst(
        boss.x + (Math.random() - 0.5) * 90,
        boss.y - 45 * scale,
        1,
        boss.finalPhase === 2 ? '#c084fc' : '#2dd4bf',
      );
    }

    const seqIdx = Math.min(seqDef.sequence.length - 1, Math.max(0, boss.finalSeqIndex ?? 0));
    const curStep = seqDef.sequence[seqIdx];
    const firedSet = boss.finalEventsFired ?? (boss.finalEventsFired = new Set<string>());

    // Fire frame-level sequence events once per entry into this sequence frame
    for (let eIdx = 0; eIdx < seqDef.events.length; eIdx++) {
      const ev = seqDef.events[eIdx];
      if (ev.frame !== seqIdx) continue;
      const fireKey = `${anim}_${seqIdx}_${eIdx}`;
      if (firedSet.has(fireKey)) continue;
      firedSet.add(fireKey);

      if (ev.type === 'cameraShake' && ev.durationMs) {
        this.triggerShake(ev.durationMs / 1000, anim === 'phase2' ? 10 : anim === 'scythe' ? 8 : 5);
        if (anim === 'scythe') {
          this.spawnDustBurst(boss.x + (boss.facing === 'right' ? 80 : -80), boss.y - 12, 16, '#c084fc');
        }
      } else if (ev.type === 'cameraZoom' && ev.zoom) {
        this.startCameraZoom(ev.zoom, ev.easeMs ?? 300);
        // Summon abyss sky strikes during ultimate_channel release (frame 2 of special)
        if (anim === 'special' && !this.trainingMode) {
          const strikeCount = boss.finalPhase === 2 ? 4 : 2;
          for (let k = 0; k < strikeCount; k++) {
            const spread = (k - (strikeCount - 1) / 2) * 145 + (Math.random() - 0.5) * 40;
            const wx = Math.max(arenaMin + 30, Math.min(arenaMax - 30, this.px + spread));
            this.skyWarnings.push({
              id: this.nextProjectileId++,
              kind: 'abyss',
              x: wx,
              targetY: groundY,
              timer: 0.72,
              maxTimer: 0.72,
            });
          }
          gameAudio.playArchmageCast('rain');
        }
      } else if (ev.type === 'spawnEffect' && ev.effect) {
        const efDef = cfg.effects.frames.find((f) => f.name === ev.effect);
        if (efDef) {
          const offset = ev.offset ?? efDef.offset;
          // Exact JSON flip rule: x' = -(offset.x + effect.width) when facing left
          const localX = boss.facing === 'right' ? offset.x : -(offset.x + efDef.width);
          const worldX = boss.x + localX * scale;
          const worldY = boss.y + offset.y * scale;
          if (!boss.finalActiveEffects) boss.finalActiveEffects = [];
          boss.finalActiveEffects.push({
            name: ev.effect,
            x: worldX,
            y: worldY,
            facing: boss.facing,
            timer: 0.28,
            maxTimer: 0.28,
          });
        }
      } else if (ev.type === 'projectile' && ev.attack === 'spectral_wave') {
        const atkDef = cfg.attacks.spectral_wave;
        const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
        const spawnX = boss.x + dir * (138 * scale);
        const spawnY = Math.max(76, Math.min(groundY - 62, boss.y - 84 * scale));
        const spd = ev.speed ?? 380;
        const aimX = this.px;
        const aimY = this.py - STAND_H * 0.55;
        const dxAim = aimX - spawnX;
        const dyAim = aimY - spawnY;
        const baseAngle = Math.atan2(dyAim, Math.abs(dxAim) < 40 ? dir * 40 : dxAim);
        const angles = boss.finalPhase === 2 ? [baseAngle, baseAngle - 0.22, baseAngle + 0.22] : [baseAngle];
        for (const ang of angles) {
          const vx = Math.cos(ang) * spd;
          const vy = Math.sin(ang) * spd;
          this.bossProjectiles.push({
            id: this.nextProjectileId++,
            kind: 'spectral_wave',
            x: spawnX,
            y: spawnY,
            vx,
            vy,
            gravity: ev.gravity ?? 0,
            dir: vx >= 0 ? 1 : -1,
            age: 0,
            damage: atkDef.damage,
            knockbackX: atkDef.knockback.x * dir,
            knockbackY: atkDef.knockback.y,
          });
        }
        gameAudio.playArchmageCast('orb');
      }
    }

    // Active hitbox checks during attack event frames
    const activeW = this.crouching ? CROUCH_W : STAND_W;
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const pLeft = this.px - activeW / 2;
    const pRight = this.px + activeW / 2;
    const pTop = this.py - activeH;
    const pBottom = this.py;

    if (anim !== 'defeat' && this.invulnTimer <= 0) {
      for (const ev of seqDef.events) {
        if (ev.type !== 'hitbox' || !ev.attack || ev.frame !== seqIdx) continue;
        const atkDef = cfg.attacks[ev.attack];
        if (!atkDef || boss.finalHitCooldowns[ev.attack]) continue;
        const hitRect = this.getFinalBossWorldBox(boss, atkDef.hitbox);
        if (
          pRight > hitRect.left &&
          pLeft < hitRect.right &&
          pBottom > hitRect.top &&
          pTop < hitRect.bottom
        ) {
          boss.finalHitCooldowns[ev.attack] = Math.max(200, atkDef.hitCooldownMs || 350);
          const knockDir: 1 | -1 = boss.facing === 'right' ? 1 : -1;
          this.applyDamage(atkDef.damage, false, knockDir);
          if (atkDef.knockback.y < 0 && this.shieldTimer <= 0) {
            this.vy = Math.min(this.vy, atkDef.knockback.y * 0.9);
          }
          break;
        }
      }
    }

    // Advance sequence timer
    const stepElapsed = (boss.finalSeqElapsedMs ?? 0) + dt * 1000 * speedMult;
    if (stepElapsed >= curStep.durationMs) {
      const nextIdx = seqIdx + 1;
      if (nextIdx < seqDef.sequence.length) {
        boss.finalSeqIndex = nextIdx;
        boss.finalSeqElapsedMs = stepElapsed - curStep.durationMs;
      } else if (seqDef.loop) {
        boss.finalSeqIndex = 0;
        boss.finalSeqElapsedMs = stepElapsed - curStep.durationMs;
      } else if (anim === 'defeat') {
        boss.finalSeqElapsedMs = curStep.durationMs;
        if (!boss.defeatFinished) {
          boss.defeatFinished = true;
          boss.defeatHoldTimer = 0;
          this.spawnDustBurst(boss.x, groundY - 96, 30, '#c084fc');
          this.spawnDustBurst(boss.x, groundY - 96, 20, '#38bdf8');
          if (!this.trainingMode && !this.homeCrystal) {
            this.homeCrystal = {
              x: Math.max(arenaMin + 60, Math.min(arenaMax - 60, boss.x)),
              y: groundY - 96,
              vy: -340,
              grounded: false,
              collected: false,
              age: 0,
            };
            this.spawnDustBurst(boss.x, groundY - 88, 28, '#38bdf8');
            this.spawnDustBurst(boss.x, groundY - 88, 18, '#fef08a');
            gameAudio.playUpgrade();
            this.emitHudSnapshot();
          }
        } else {
          boss.defeatHoldTimer += dt;
          if (Math.random() < dt * 18 && boss.defeatHoldTimer < 1.0) {
            this.spawnDustBurst(
              boss.x + (Math.random() - 0.5) * 140,
              groundY - 40 - Math.random() * 160,
              2,
              Math.random() < 0.5 ? '#c084fc' : '#67e8f9',
            );
          }
          if (this.trainingMode && boss.defeatHoldTimer >= 1.35) {
            boss.hp = boss.maxHp;
            boss.finalPhase = 1;
            boss.finalPhase2Done = false;
            boss.finalHitCooldowns = {};
            boss.defeatHoldTimer = 0;
            boss.defeatFinished = false;
            boss.y = groundY - 72;
            boss.archTargetY = groundY - 72;
            this.setBossAnim(boss, 'idle');
            this.setFinalBossAnim(boss, 'idle');
            this.spawnDustBurst(boss.x, boss.y - 110, 26, '#c084fc');
            this.emitHudSnapshot();
          }
        }
      } else {
        // Sequence finished — ease camera back after special/phase2 and return to idle
        if (anim === 'special' || anim === 'phase2') {
          this.startCameraZoom(1.0, 350);
        }
        if (anim === 'teleport') {
          const side: 1 | -1 = this.px < (arenaMin + arenaMax) * 0.5 ? 1 : -1;
          const dist = 250 + Math.random() * 150;
          const hoverBands = [groundY - 14, groundY - 78, groundY - 116];
          const chosenY = hoverBands[Math.floor(Math.random() * hoverBands.length)];
          boss.x = Math.max(arenaMin + 80, Math.min(arenaMax - 80, this.px + side * dist));
          boss.y = chosenY;
          boss.archTargetY = chosenY;
          boss.facing = this.px >= boss.x ? 'right' : 'left';
          this.spawnDustBurst(boss.x, boss.y - 110, 20, '#c084fc');
          gameAudio.playArchmageCast('blink');
        }
        this.setFinalBossAnim(boss, seqDef.next ?? 'idle');
      }
    } else {
      boss.finalSeqElapsedMs = stepElapsed;
    }

    // Autonomous Flying AI when unlocked (idle / advance)
    if (!seqDef.lockInput && anim !== 'defeat') {
      boss.facing = this.px >= boss.x ? 'right' : 'left';
      const distX = Math.abs(this.px - boss.x);
      const decCd = (boss.finalDecisionCooldown ?? 0.9) - dt;
      boss.finalDecisionCooldown = decCd;

      if (anim === 'advance') {
        const moveDir = this.px >= boss.x ? 1 : -1;
        const advanceSpeed = (boss.finalPhase === 2 ? 225 : 165) * chillMult;
        boss.x = Math.max(arenaMin + 60, Math.min(arenaMax - 60, boss.x + moveDir * advanceSpeed * dt));
        // Dynamically track elevated Arif onto the 3 one-way platforms while gliding
        if (this.py < groundY - 50) {
          boss.archTargetY = Math.max(minFlyY, groundY - 112);
        }
        if (distX <= 200 * (scale / 1.7)) {
          this.setFinalBossAnim(boss, 'idle');
        }
      }

      if (decCd <= 0) {
        const [minCd, maxCd] = phaseCfg.cooldownMs;
        boss.finalDecisionCooldown = ((minCd + Math.random() * (maxCd - minCd)) * 0.85) / 1000;

        // Pick a lively aerial altitude on every decision
        if (this.py < groundY - 60) {
          boss.archTargetY = Math.random() < 0.7 ? groundY - 112 : groundY - 72;
        } else {
          const bands = [groundY - 16, groundY - 74, groundY - 116];
          boss.archTargetY = bands[Math.floor(Math.random() * bands.length)];
        }

        // If very far or crowded, aerial blink-teleport to flank Arif
        if (distX > 490 || (Math.random() < 0.24 && distX < 175)) {
          this.setFinalBossAnim(boss, 'teleport');
          this.spawnDustBurst(boss.x, boss.y - 110, 16, '#a855f7');
          return;
        }

        // Choose attack from current phase pool
        const pool = phaseCfg.attackPool;
        const wantMelee = distX <= 265;
        const candidates = pool.filter((k) => {
          if (k === 'ultimate_channel') return (boss.finalPhase ?? 1) === 2 && Math.random() < 0.55;
          if (wantMelee) return k !== 'spectral_wave' || Math.random() < 0.4;
          return k === 'spectral_wave' || Math.random() < 0.35;
        });
        const chosen: FinalBossAttackKey =
          (candidates.length > 0 ? candidates : pool)[
            Math.floor(Math.random() * (candidates.length > 0 ? candidates.length : pool.length))
          ] ?? 'spectral_wave';
        boss.finalLastAttack = chosen;

        if (chosen === 'spectral_wave' || chosen === 'ultimate_channel') {
          this.setFinalBossAnim(boss, 'special');
        } else if (wantMelee) {
          this.setFinalBossAnim(boss, 'scythe');
        } else {
          this.setFinalBossAnim(boss, 'advance');
        }
      }
    }
  }

  private drawFinalBoss(ctx: CanvasRenderingContext2D, boss: BossState) {
    const fb = this.sprites.finalBoss;
    if (!fb) return;
    const cfg = fb.config;
    const scale = this.getFinalBossScale();
    const frameIdx = this.getFinalBossCurrentFrameIndex(boss);
    const frameCanvas = fb.characterFrames[frameIdx];
    if (!frameCanvas) return;

    const pivX = Math.round(cfg.character.pivot[0] * scale);
    const pivY = Math.round(cfg.character.pivot[1] * scale);
    const drawW = Math.round(cfg.character.frameWidth * scale);
    const drawH = Math.round(cfg.character.frameHeight * scale);
    const sx = Math.round(boss.x - this.camX);
    const sy = Math.round(boss.y);
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const altitude = Math.max(0, groundY - boss.y);
    const shadowRatio = Math.max(0.45, 1 - altitude / 240);

    // Dissolve fade-out after defeat animation completes (so sprite doesn't stay frozen kneeling)
    const defeatFadeAlpha =
      boss.anim === 'defeat' && boss.defeatFinished
        ? Math.max(0, 1 - boss.defeatHoldTimer / 0.95)
        : 1;
    if (defeatFadeAlpha <= 0.01) {
      return;
    }

    // Grounded contact shadow projected onto arena floor (shrinks subtly as boss flies higher)
    const shadowW = Math.round(156 * (scale / 1.7) * shadowRatio);
    ctx.fillStyle =
      boss.anim === 'defeat'
        ? `rgba(10, 8, 22, ${(0.25 * defeatFadeAlpha).toFixed(2)})`
        : `rgba(10, 8, 22, ${(0.45 * shadowRatio).toFixed(2)})`;
    ctx.fillRect(sx - Math.round(shadowW / 2), Math.round(groundY) - 5, shadowW, Math.max(5, Math.round(9 * shadowRatio)));

    ctx.save();
    ctx.globalAlpha = defeatFadeAlpha;
    ctx.translate(sx, sy);
    if (boss.facing === 'left') {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);

    // Damage flash on sprite silhouette
    if (boss.hurtFlashTimer > 0 && Math.floor(boss.hurtFlashTimer * 30) % 2 === 0) {
      ctx.globalAlpha = 0.52 * defeatFadeAlpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);
    }
    ctx.restore();

    // Draw spawned sprite effects (spectral_blades) with exact flip offset
    if (boss.finalActiveEffects && boss.finalActiveEffects.length > 0) {
      for (const ef of boss.finalActiveEffects) {
        const efCanvas = fb.effectFrames[ef.name];
        if (!efCanvas) continue;
        const efW = Math.round(efCanvas.width * scale);
        const efH = Math.round(efCanvas.height * scale);
        const ex = Math.round(ef.x - this.camX);
        const ey = Math.round(ef.y);
        ctx.save();
        ctx.globalAlpha = Math.max(0.25, Math.min(1, ef.timer / ef.maxTimer));
        if (ef.facing === 'left') {
          ctx.translate(ex + efW, ey);
          ctx.scale(-1, 1);
          ctx.drawImage(efCanvas, 0, 0, efW, efH);
        } else {
          ctx.drawImage(efCanvas, ex, ey, efW, efH);
        }
        ctx.restore();
      }
    }

    if (boss.chilledTimer > 0 && boss.anim !== 'defeat') {
      const tw = Math.floor(this.simTime * 10) % 2 === 0;
      ctx.fillStyle = tw ? '#e0f2fe' : '#38bdf8';
      ctx.fillRect(sx - 64, sy - 190, 7, 7);
      ctx.fillRect(sx + 56, sy - 140, 7, 7);
    }

    if (this.debugOpts.showHitbox) {
      const hurt = this.getBossHurtRect(boss);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        Math.round(hurt.left - this.camX),
        Math.round(hurt.top),
        Math.round(hurt.width),
        Math.round(hurt.height),
      );
      const anim: FinalBossAnimName = boss.finalAnim ?? 'idle';
      const seqDef = cfg.character.sequences[anim];
      const seqIdx = Math.min(seqDef.sequence.length - 1, Math.max(0, boss.finalSeqIndex ?? 0));
      for (const ev of seqDef.events) {
        if (ev.type === 'hitbox' && ev.attack && ev.frame === seqIdx) {
          const atk = cfg.attacks[ev.attack];
          if (atk) {
            const hb = this.getFinalBossWorldBox(boss, atk.hitbox);
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 2;
            ctx.strokeRect(
              Math.round(hb.left - this.camX),
              Math.round(hb.top),
              Math.round(hb.width),
              Math.round(hb.height),
            );
          }
        }
      }
    }
  }

  private updateHomeCrystal(dt: number) {
    const c = this.homeCrystal;
    if (!c || c.collected) return;
    c.age += dt;
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    if (!c.grounded) {
      c.vy += GRAVITY * 0.68 * dt;
      c.y += c.vy * dt;
      if (c.y >= groundY - 22) {
        c.y = groundY - 22;
        if (Math.abs(c.vy) > 120) {
          c.vy = -c.vy * 0.38;
          this.spawnDustBurst(c.x, groundY - 4, 8, '#7dd3fc');
        } else {
          c.vy = 0;
          c.grounded = true;
        }
      }
    }

    // Player pickup check
    const dx = this.px - c.x;
    const dy = (this.py - 54) - c.y;
    if (Math.abs(dx) <= 44 && Math.abs(dy) <= 68) {
      c.collected = true;
      this.finalBossEndingHold = true;
      this.boltCompActive = true;
      this.boltCompX = Math.max(
        this.level.arenaMinX ?? 110,
        Math.min(this.level.worldWidth - 110, this.px + (this.facing === 'right' ? -68 : 68)),
      );
      this.boltCompY = groundY;
      this.boltCompVy = 0;
      this.boltCompGrounded = true;
      this.boltCompDir = this.px >= this.boltCompX ? 1 : -1;
      this.boltCompAnim = 'idle';
      this.spawnDustBurst(c.x, c.y, 32, '#38bdf8');
      this.spawnDustBurst(c.x, c.y, 24, '#fef08a');
      gameAudio.playVictory();
      this.emitHudSnapshot();
      this.callbacks.onHomeCrystalCollected?.();
    }
  }

  private drawHomeCrystal(ctx: CanvasRenderingContext2D) {
    const c = this.homeCrystal;
    if (!c || c.collected) return;
    const bob = Math.sin(this.simTime * 5) * 6;
    const sx = Math.round(c.x - this.camX);
    const sy = Math.round(c.y + bob);

    // Shadow on ground
    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    ctx.fillStyle = 'rgba(14, 165, 233, 0.28)';
    ctx.fillRect(sx - 18, groundY - 4, 36, 6);

    // Crisp pixel diamond crystal (blue-gold core)
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(sx - 6, sy - 24, 12, 4);
    ctx.fillRect(sx - 12, sy - 20, 24, 6);
    ctx.fillRect(sx - 16, sy - 14, 32, 16);
    ctx.fillRect(sx - 12, sy + 2, 24, 8);
    ctx.fillRect(sx - 6, sy + 10, 12, 6);
    ctx.fillRect(sx - 2, sy + 16, 4, 4);

    // Bright cyan inner facet
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(sx - 4, sy - 18, 10, 24);
    ctx.fillRect(sx - 10, sy - 12, 16, 12);

    // Gold starlight core
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sx - 4, sy - 8, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2, sy - 6, 4, 4);

    // Twinkling pixel motes around crystal
    const tw = Math.floor(this.simTime * 8) % 2 === 0;
    ctx.fillStyle = tw ? '#fef08a' : '#bae6fd';
    ctx.fillRect(sx - 24, sy - 16, 4, 4);
    ctx.fillRect(sx + 20, sy - 6, 4, 4);
    ctx.fillRect(sx - 18, sy + 12, 3, 3);

    // Bobbing indicator arrow above crystal
    const arrowY = sy - 42 + Math.round(Math.sin(this.simTime * 7) * 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx - 8, arrowY, 16, 4);
    ctx.fillRect(sx - 6, arrowY + 4, 12, 4);
    ctx.fillRect(sx - 4, arrowY + 8, 8, 3);
    ctx.fillRect(sx - 2, arrowY + 11, 4, 3);
  }

  private setBoltCompAnim(anim: BoltAnimName) {
    if (this.boltCompAnim === anim) return;
    const prev = this.boltCompAnim;
    this.boltCompAnim = anim;
    this.boltCompFramePos = prev === 'idle' && anim === 'walk' ? 1 : 0;
    this.boltCompFrameElapsedMs = 0;
    this.boltCompEventsFired = new Set();
  }

  private updateBoltCompanion(dt: number) {
    if (!this.boltCompActive || !this.sprites.bolt) return;
    const aiCfg = this.sprites.bolt.config.aiConfig;

    if (this.finalBossEndingHold) {
      this.setBoltCompAnim('idle');
      const next = this.advanceBoltFrame(
        this.boltCompAnim,
        this.boltCompFramePos,
        this.boltCompFrameElapsedMs,
        dt,
      );
      this.boltCompFramePos = next.framePos;
      this.boltCompFrameElapsedMs = next.elapsedMs;
      return;
    }

    const groundY = this.level.bossSpawnY ?? this.level.platforms[0]?.y ?? GROUND_Y;
    const minX = Math.max(96, this.level.arenaMinX ?? 110);
    const maxX = Math.min(this.level.worldWidth - 96, this.level.arenaMaxX ?? this.level.worldWidth - 110);
    const floatingPlats = this.level.platforms.filter((p) => p.oneWay && p.kind === 'floating');

    if (this.boltCompDropThroughTimer > 0) this.boltCompDropThroughTimer = Math.max(0, this.boltCompDropThroughTimer - dt);
    if (this.boltCompBlinkCd > 0) this.boltCompBlinkCd = Math.max(0, this.boltCompBlinkCd - dt);
    if (this.boltCompBossHitCooldown > 0) this.boltCompBossHitCooldown = Math.max(0, this.boltCompBossHitCooldown - dt);
    if (this.boltCompAttackCd > 0) this.boltCompAttackCd = Math.max(0, this.boltCompAttackCd - dt);
    if (this.boltCompDashFxTimer > 0) this.boltCompDashFxTimer = Math.max(0, this.boltCompDashFxTimer - dt);

    const boss = this.boss && this.boss.anim !== 'defeat' ? this.boss : null;
    const isPhase2Boss = Boolean(boss && boss.kind === 'final_boss' && (boss.finalPhase ?? 1) >= 2);
    const isBossAirborne = Boolean(boss && boss.y < groundY - 70);

    // 1. Flanking scoring driven by aiConfig (decisionCooldownMs, preferDifferentPlatformThanPlayer, avoidBossHazardZones)
    this.boltCompDecisionTimer -= dt;
    if (boss && this.boltCompDecisionTimer <= 0) {
      const baseCd = Math.max(0.6, (aiCfg.decisionCooldownMs ?? 900) / 1000);
      this.boltCompDecisionTimer = baseCd * (0.78 + Math.random() * 0.22);
      const bossAnim: FinalBossAnimName = boss.finalAnim ?? 'idle';
      const playerPlatIdx = floatingPlats.findIndex(
        (p) => Math.abs(this.py - p.y) <= 14 && this.px >= p.x - 16 && this.px <= p.x + p.w + 16,
      );
      const playerSide: 1 | -1 = this.px >= boss.x ? 1 : -1;

      const scoreZone = (idx: number, zx: number, zy: number): number => {
        let s = 50;
        if (aiCfg.preferDifferentPlatformThanPlayer) {
          if (idx !== playerPlatIdx) s += 34;
          else s -= 22;
        }
        const zSide: 1 | -1 = zx >= boss.x ? 1 : -1;
        if (zSide !== playerSide) s += 24;
        const distBoss = Math.abs(zx - boss.x);
        if (distBoss >= 110 && distBoss <= 330) s += 36;
        else if (distBoss > 460) s -= 24;
        if (zy <= groundY - 90 && zy >= groundY - 230) {
          s += isBossAirborne ? 24 : 14;
        }

        if (aiCfg.avoidBossHazardZones) {
          if (bossAnim === 'scythe' && Math.abs(zy - groundY) < 40 && distBoss < 280) s -= 90;
          if (bossAnim === 'special' && distBoss < 240) s -= 80;
          for (const proj of this.bossProjectiles) {
            if (Math.abs(proj.x - zx) < 160 && Math.abs(proj.y - (zy - 50)) < 110) s -= 70;
          }
        }
        return s + Math.random() * 8;
      };

      let bestIdx = -1;
      const flankDist = Math.max(140, (aiCfg.flankOffsetPx ?? 90) * 2.0);
      const groundFlankX = Math.max(
        minX + 40,
        Math.min(maxX - 40, boss.x + (playerSide === 1 ? -flankDist : flankDist)),
      );
      let bestScore = scoreZone(-1, groundFlankX, groundY);
      for (let i = 0; i < floatingPlats.length; i++) {
        const p = floatingPlats[i];
        const sc = scoreZone(i, p.x + p.w * 0.5, p.y);
        if (sc > bestScore) {
          bestScore = sc;
          bestIdx = i;
        }
      }
      this.boltCompTargetPlatIdx = bestIdx;
    }

    const targetPlat =
      this.boltCompTargetPlatIdx >= 0 && this.boltCompTargetPlatIdx < floatingPlats.length
        ? floatingPlats[this.boltCompTargetPlatIdx]
        : null;
    const bossSide = this.px >= (boss?.x ?? this.boltCompX) ? -1 : 1;
    const targetX = targetPlat
      ? targetPlat.x + targetPlat.w * 0.5
      : boss
        ? Math.max(minX + 36, Math.min(maxX - 36, boss.x + bossSide * Math.max(150, (aiCfg.flankOffsetPx ?? 90) * 2.0)))
        : Math.max(minX + 36, Math.min(maxX - 36, this.px - (aiCfg.followDistancePx ?? 120)));
    const targetY = targetPlat ? targetPlat.y : groundY;

    // 2. Attacking boss with aggressive yellow lightning combos (respects invulnerable/lock/hitCooldownMs, NO shake stacking)
    if (this.boltCompAttackTimer > 0) {
      this.boltCompAttackTimer -= dt;
      const facingStr: 'right' | 'left' = this.boltCompDir === 1 ? 'right' : 'left';
      if (boss) {
        this.boltCompDir = boss.x >= this.boltCompX ? 1 : -1;
      }

      const dealCompLightningHit = (dmg: number, effectType: 'thunderbolt' | 'spark_blitz' | 'lightning_arc') => {
        if (!boss || this.isBossInvulnerable(boss)) return;
        const bRect = this.getBossHurtRect(boss);
        const aimX = (bRect.left + bRect.right) * 0.5;
        const aimY = (bRect.top + bRect.bottom) * 0.45;
        this.spawnLightningBolt(this.boltCompX, this.boltCompY - 58, aimX, aimY, 0.22);
        if (effectType === 'thunderbolt') {
          this.spawnBoltEffect('thunderbolt', aimX, bRect.bottom, facingStr, { x: 0, y: 0 }, 0.3);
          this.spawnBoltEffect('spark_blitz', aimX, aimY, facingStr, { x: 0, y: 0 }, 0.22);
        } else {
          this.spawnBoltEffect(effectType, aimX, aimY, facingStr, { x: 0, y: 0 }, 0.2);
        }
        boss.hp = Math.max(0, boss.hp - dmg);
        boss.hurtFlashTimer = 0.16;
        gameAudio.playArchmageCast('blink');
        if (boss.hp <= 0) {
          this.handleBossDefeated(boss, '#facc15', 500, 25);
        } else if (boss.kind === 'final_boss') {
          this.onFinalBossHitReaction(boss, false);
        }
        this.emitHudSnapshot();
      };

      if (!this.boltCompAttackHitDone && this.boltCompAttackTimer <= 0.32) {
        this.boltCompAttackHitDone = true;
        if (boss && !this.isBossInvulnerable(boss) && this.boltCompBossHitCooldown <= 0) {
          this.boltCompBossHitCooldown = isPhase2Boss ? 0.16 : 0.22;
          const firstDmg =
            this.boltCompAttackKind === 'thunder_blink'
              ? isPhase2Boss ? 18 : 14
              : isPhase2Boss ? 9 : 7;
          dealCompLightningHit(
            firstDmg,
            this.boltCompAttackKind === 'thunder_blink' ? 'thunderbolt' : 'spark_blitz',
          );
        }
      }

      if (
        this.boltCompAttackKind === 'rapid_strike' &&
        !this.boltCompSecondHitDone &&
        this.boltCompAttackTimer <= 0.14
      ) {
        this.boltCompSecondHitDone = true;
        if (boss && !this.isBossInvulnerable(boss) && boss.hp > 0) {
          this.boltCompBossHitCooldown = isPhase2Boss ? 0.16 : 0.22;
          dealCompLightningHit(isPhase2Boss ? 10 : 8, 'lightning_arc');
        }
      }

      if (this.boltCompAttackTimer <= 0) {
        this.setBoltCompAnim('idle');
      }
    } else if (this.boltCompAnim === 'land' && this.boltCompGrounded) {
      // Brief touchdown recovery handled by sequence advance below
    } else {
      // 3. Move / Jump / Drop-through / Aggressive Blink toward flanking platform
      const dx = targetX - this.boltCompX;
      const dy = targetY - this.boltCompY;
      const moveSpeed = boss
        ? Math.abs(dx) > 90 ? 310 : 185
        : Math.abs(dx) > 120 ? 240 : 140;
      if (Math.abs(dx) > 18) {
        const moveDir: 1 | -1 = dx > 0 ? 1 : -1;
        this.boltCompDir = moveDir;
        this.boltCompX = Math.max(minX, Math.min(maxX, this.boltCompX + moveDir * moveSpeed * dt));
        if (this.boltCompGrounded) this.setBoltCompAnim(Math.abs(dx) > 95 ? 'run' : 'walk');
      } else {
        this.boltCompDir = boss ? (boss.x >= this.boltCompX ? 1 : -1) : this.px >= this.boltCompX ? 1 : -1;
        if (this.boltCompGrounded) this.setBoltCompAnim('idle');
      }

      if (this.boltCompGrounded) {
        if (dy < -42 && Math.abs(dx) < 230) {
          this.boltCompVy = -650;
          this.boltCompGrounded = false;
          this.setBoltCompAnim('jump');
          this.spawnDustBurst(this.boltCompX, this.boltCompY - 2, 8, '#fef08a');
        } else if (aiCfg.canDropThrough && dy > 42 && this.boltCompY < groundY - 20) {
          this.boltCompDropThroughTimer = (aiCfg.dropThroughDurationMs ?? 260) / 1000;
          this.boltCompGrounded = false;
          this.boltCompVy = 80;
          this.setBoltCompAnim('fall');
        }
      }

      // Stuck detection + aggressive Thunder Blink gap-closer when boss flies far across the arena
      const moved = Math.abs(this.boltCompX - this.boltCompLastX);
      if (moved < 2 && (Math.abs(dx) > 90 || Math.abs(dy) > 90)) {
        this.boltCompStuckTimer += dt;
      } else {
        this.boltCompStuckTimer = 0;
      }
      this.boltCompLastX = this.boltCompX;
      const farFromBoss = Boolean(boss && Math.abs(boss.x - this.boltCompX) > 360 && Math.abs(dx) > 140);
      if ((this.boltCompStuckTimer > 0.55 || farFromBoss) && this.boltCompBlinkCd <= 0) {
        this.boltCompStuckTimer = 0;
        this.boltCompBlinkCd = isPhase2Boss ? 1.25 : 1.55;
        const oldX = this.boltCompX;
        const oldY = this.boltCompY;
        const facingStr: 'right' | 'left' = this.boltCompDir === 1 ? 'right' : 'left';
        this.spawnBoltEffect('lightning_trail', oldX, oldY - 48, facingStr, { x: 0, y: 0 }, 0.22);
        this.boltCompX = Math.max(minX, Math.min(maxX, targetX));
        this.boltCompY = targetY;
        this.boltCompVy = 0;
        this.boltCompGrounded = true;
        this.boltCompDashFxTimer = 0.18;
        this.boltCompAttackCd = Math.min(this.boltCompAttackCd, 0.12);
        this.spawnLightningBolt(oldX, oldY - 56, this.boltCompX, this.boltCompY - 56, 0.2);
        this.spawnBoltEffect('spark_blitz', this.boltCompX, this.boltCompY - 40, facingStr, { x: 0, y: 0 }, 0.2);
        gameAudio.playArchmageCast('blink');
      }

      // Fire autonomous lightning barrage when in line-of-fire & boss is vulnerable
      if (
        boss &&
        this.boltCompAttackCd <= 0 &&
        !this.isBossInvulnerable(boss) &&
        Math.abs(boss.x - this.boltCompX) <= 520 &&
        this.boltCompBossHitCooldown <= 0
      ) {
        const blinkChance = isPhase2Boss || isBossAirborne ? 0.55 : 0.48;
        this.boltCompAttackKind = Math.random() < blinkChance ? 'thunder_blink' : 'rapid_strike';
        this.boltCompDir = boss.x >= this.boltCompX ? 1 : -1;
        this.boltCompAttackTimer = this.boltCompAttackKind === 'thunder_blink' ? 0.52 : 0.48;
        this.boltCompAttackHitDone = false;
        this.boltCompSecondHitDone = false;
        this.boltCompAttackCd = isPhase2Boss
          ? 0.42 + Math.random() * 0.24
          : 0.58 + Math.random() * 0.34;
        this.setBoltCompAnim(this.boltCompAttackKind);
      }
    }

    // 4. One-way platform & ground physics
    const wasCompGrounded = this.boltCompGrounded;
    if (!this.boltCompGrounded) {
      const prevY = this.boltCompY;
      this.boltCompVy = Math.min(MAX_FALL_SPEED, this.boltCompVy + GRAVITY * dt);
      this.boltCompY += this.boltCompVy * dt;

      if (this.boltCompVy >= 0) {
        if (this.boltCompDropThroughTimer <= 0) {
          for (const p of floatingPlats) {
            if (
              this.boltCompX >= p.x - 8 &&
              this.boltCompX <= p.x + p.w + 8 &&
              prevY <= p.y + 8 &&
              this.boltCompY >= p.y
            ) {
              this.boltCompY = p.y;
              this.boltCompVy = 0;
              this.boltCompGrounded = true;
              break;
            }
          }
        }
        if (!this.boltCompGrounded && this.boltCompY >= groundY) {
          this.boltCompY = groundY;
          this.boltCompVy = 0;
          this.boltCompGrounded = true;
        }
      }
    } else if (this.boltCompY < groundY - 6) {
      const stillOnPlat = floatingPlats.some(
        (p) =>
          Math.abs(this.boltCompY - p.y) <= 8 &&
          this.boltCompX >= p.x - 10 &&
          this.boltCompX <= p.x + p.w + 10,
      );
      if (!stillOnPlat) {
        this.boltCompGrounded = false;
        if (this.boltCompAttackTimer <= 0) {
          this.setBoltCompAnim('fall');
        }
      }
    }

    if (!wasCompGrounded && this.boltCompGrounded) {
      const facingStr: 'right' | 'left' = this.boltCompDir === 1 ? 'right' : 'left';
      this.spawnBoltEffect('ground_burst', this.boltCompX, this.boltCompY, facingStr, { x: 0, y: 0 }, 0.22);
      this.spawnDustBurst(this.boltCompX, this.boltCompY - 2, 7, '#cbe8b4');
      if (this.boltCompAttackTimer <= 0) {
        this.setBoltCompAnim('land');
      }
    }

    // 5. Advance jump / fall / land / ground sequences
    if (!this.boltCompGrounded && this.boltCompAttackTimer <= 0) {
      if (this.boltCompVy < 0) {
        if (this.boltCompAnim !== 'jump') this.setBoltCompAnim('jump');
        this.boltCompFramePos = this.getBoltJumpFrameForVy(this.boltCompVy);
        this.boltCompFrameElapsedMs = 0;
      } else {
        if (this.boltCompAnim !== 'fall') this.setBoltCompAnim('fall');
        const next = this.advanceBoltFrame('fall', this.boltCompFramePos, this.boltCompFrameElapsedMs, dt);
        this.boltCompFramePos = next.framePos;
        this.boltCompFrameElapsedMs = next.elapsedMs;
      }
    } else {
      const next = this.advanceBoltFrame(
        this.boltCompAnim,
        this.boltCompFramePos,
        this.boltCompFrameElapsedMs,
        dt,
      );
      this.boltCompFramePos = next.framePos;
      this.boltCompFrameElapsedMs = next.elapsedMs;
      if (next.finished && this.boltCompAnim === 'land') {
        this.setBoltCompAnim(next.nextAnim ?? 'idle');
      }
    }
  }

  private drawBoltCompanion(ctx: CanvasRenderingContext2D) {
    if (!this.boltCompActive || !this.sprites.bolt) return;
    const displayAnim: BoltAnimName =
      !this.boltCompGrounded && this.boltCompAttackTimer <= 0
        ? this.boltCompVy < 0
          ? 'jump'
          : 'fall'
        : this.boltCompAnim;
    this.drawBoltSprite(
      ctx,
      this.boltCompX,
      this.boltCompY,
      this.boltCompDir === 1 ? 'right' : 'left',
      displayAnim,
      this.boltCompFramePos,
      0,
      0,
      this.boltCompDashFxTimer,
      false,
    );
  }

  private drawBoltAssist(ctx: CanvasRenderingContext2D) {
    if (!this.boltAssistActive || !this.sprites.bolt) return;
    const displayAnim: BoltAnimName =
      !this.boltAssistGrounded && this.boltAssistState !== 'attack'
        ? this.boltAssistVy < 0
          ? 'jump'
          : 'fall'
        : this.boltAssistAnim;
    this.drawBoltSprite(
      ctx,
      this.boltAssistX,
      this.boltAssistY,
      this.boltAssistDir === 1 ? 'right' : 'left',
      displayAnim,
      this.boltAssistFramePos,
      0,
      0,
      0,
      false,
    );
  }

  private drawBossProjectiles(ctx: CanvasRenderingContext2D) {
    if (this.bossProjectiles.length === 0) return;

    const cfg = this.sprites.golem.config;
    const drawW = Math.round(cfg.meta.frameWidth * GOLEM_SCALE);
    const drawH = Math.round(cfg.meta.frameHeight * GOLEM_SCALE);

    for (const proj of this.bossProjectiles) {
      if (proj.kind === 'spectral_wave') {
        const efCanvas = this.sprites.finalBoss?.effectFrames.spectral_blades;
        if (efCanvas) {
          const fbScale = this.getFinalBossScale();
          const drawW = Math.round(efCanvas.width * fbScale);
          const drawH = Math.round(efCanvas.height * fbScale);
          const sx = Math.round(proj.x - this.camX);
          const sy = Math.round(proj.y);
          ctx.save();
          ctx.translate(sx, sy);
          if (proj.dir === -1) {
            ctx.scale(-1, 1);
            const angle = Math.atan2(proj.vy, Math.max(1, Math.abs(proj.vx)));
            if (Math.abs(angle) > 0.02) ctx.rotate(angle);
          } else {
            const angle = Math.atan2(proj.vy, Math.max(1, Math.abs(proj.vx)));
            if (Math.abs(angle) > 0.02) ctx.rotate(angle);
          }
          ctx.drawImage(efCanvas, -Math.round(drawW / 2), -Math.round(drawH / 2), drawW, drawH);
          ctx.restore();
        }
        continue;
      }
      if (proj.kind !== 'laser' && proj.kind !== 'boulder') {
        drawArchmageProjectile(ctx, proj, this.camX, this.simTime);
        continue;
      }

      const pCfg = cfg.projectiles[proj.kind];
      const frameCanvas = this.sprites.golem.frames[pCfg.frame];
      if (!frameCanvas) continue;

      const pivX = Math.round(pCfg.pivot[0] * GOLEM_SCALE);
      const pivY = Math.round(pCfg.pivot[1] * GOLEM_SCALE);
      const sx = Math.round(proj.x - this.camX);
      const sy = Math.round(proj.y);

      ctx.save();
      ctx.translate(sx, sy);
      if (proj.dir === -1) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);
      ctx.restore();
    }
  }

  private drawIceEffects(ctx: CanvasRenderingContext2D) {
    if (this.iceEffects.length === 0) return;
    const iceCfg = this.sprites.iceAttack.config;
    const scale = PLAYER_SCALE * (iceCfg.meta.suggestedScale || 1);
    const efW = Math.round(iceCfg.effects.frameWidth * scale);
    const efH = Math.round(iceCfg.effects.frameHeight * scale);
    const efPivX = Math.round(iceCfg.effects.pivot[0] * scale);
    const efPivY = Math.round(iceCfg.effects.pivot[1] * scale);

    for (const ef of this.iceEffects) {
      const frameCanvas = this.sprites.iceAttack.effectFrames[ef.effect];
      if (!frameCanvas) continue;
      const sx = Math.round(ef.x - this.camX);
      const sy = Math.round(ef.y);

      ctx.save();
      ctx.translate(sx, sy);
      if (ef.dir === -1) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(frameCanvas, -efPivX, -efPivY, efW, efH);
      ctx.restore();

      if (this.debugOpts.showHitbox) {
        const box = this.getIceEffectWorldHitbox(ef);
        if (box) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
          ctx.fillRect(
            Math.round(box.left - this.camX),
            Math.round(box.top),
            Math.round(box.width),
            Math.round(box.height),
          );
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.strokeRect(
            Math.round(box.left - this.camX),
            Math.round(box.top),
            Math.round(box.width),
            Math.round(box.height),
          );
        }
      }
    }
  }

  private drawIceRain(ctx: CanvasRenderingContext2D) {
    if (this.iceRainProjectiles.length === 0 && this.iceRainGroundEffects.length === 0) return;
    const rainCfg = this.sprites.iceRain.config;
    const scale = PLAYER_SCALE * (rainCfg.meta.suggestedScale || 1.1);
    const efW = Math.round(rainCfg.effects.frameWidth * scale);
    const efH = Math.round(rainCfg.effects.frameHeight * scale);
    const efPivX = Math.round(rainCfg.effects.pivot[0] * scale);
    const efPivY = Math.round(rainCfg.effects.pivot[1] * scale);

    // 1. Ground impact and lingering frozen spikes
    for (const ef of this.iceRainGroundEffects) {
      const frameCanvas = this.sprites.iceRain.effectFrames[ef.effect];
      if (!frameCanvas) continue;
      const sx = Math.round(ef.x - this.camX);
      const sy = Math.round(ef.y);

      const remain = ef.durationMs - ef.elapsedMs;
      const fadeAlpha = remain < 250 ? Math.max(0, remain / 250) : 1;

      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      ctx.translate(sx, sy);
      if (ef.dir === -1) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(frameCanvas, -efPivX, -efPivY, efW, efH);
      ctx.restore();

      if (this.debugOpts.showHitbox) {
        const box = rainCfg.rain.hujan_es.hitboxes[ef.effect];
        if (box) {
          const w = box.width * scale;
          const h = box.height * scale;
          const left = ef.dir === 1 ? ef.x + box.x * scale : ef.x - (box.x + box.width) * scale;
          const top = ef.y + box.y * scale;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.fillRect(Math.round(left - this.camX), Math.round(top), Math.round(w), Math.round(h));
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(Math.round(left - this.camX), Math.round(top), Math.round(w), Math.round(h));
        }
      }
    }

    // 2. Descending ice rain projectiles
    for (const proj of this.iceRainProjectiles) {
      const frameCanvas = this.sprites.iceRain.effectFrames[proj.effect];
      if (!frameCanvas) continue;
      const sx = Math.round(proj.x - this.camX);
      const sy = Math.round(proj.y);

      ctx.save();
      ctx.translate(sx, sy);
      // Falling icicles in hujan_es_efek slant down-left (/), so flip when facing right to aim down-forward (\)
      if (proj.dir === 1) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(frameCanvas, -efPivX, -efPivY, efW, efH);
      ctx.restore();

      if (this.debugOpts.showHitbox) {
        const box = rainCfg.rain.hujan_es.hitboxes[proj.effect];
        if (box) {
          const w = box.width * scale;
          const h = box.height * scale;
          const left = proj.dir === 1 ? proj.x - (box.x + box.width) * scale : proj.x + box.x * scale;
          const top = proj.y + box.y * scale;
          ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
          ctx.fillRect(Math.round(left - this.camX), Math.round(top), Math.round(w), Math.round(h));
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(Math.round(left - this.camX), Math.round(top), Math.round(w), Math.round(h));
        }
      }
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const animName = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;
    const isFinalAttack = animName === 'finalAttack';
    const isIceRain = animName === 'hujanEs';
    const isIceAttack = animName === 'seranganEs';
    const isAttack = animName === 'serangan';
    const isCrouchWalk = animName === 'jongkokJalan';
    const faCfg = this.sprites.finalAttack.config;
    const rainCfg = this.sprites.iceRain.config;
    const iceCfg = this.sprites.iceAttack.config;
    const attackCfg = this.sprites.attack.config;
    const cwCfg = this.sprites.crouchWalk.config;
    const scale = isFinalAttack
      ? PLAYER_SCALE * (faCfg.meta.suggestedScale || 1)
      : isIceRain
        ? PLAYER_SCALE * (rainCfg.meta.suggestedScale || 1.1)
        : isIceAttack
          ? PLAYER_SCALE * (iceCfg.meta.suggestedScale || 1)
          : isAttack
            ? attackCfg.skala * PLAYER_SCALE
            : isCrouchWalk
              ? cwCfg.skala * PLAYER_SCALE
              : PLAYER_SCALE;

    const activeFrames = isFinalAttack
      ? this.sprites.finalAttack.frames
      : isIceRain
        ? this.sprites.iceRain.characterFrames
        : isIceAttack
          ? this.sprites.iceAttack.characterFrames
          : isAttack
            ? this.sprites.attack.seranganFrames
            : isCrouchWalk
              ? this.sprites.crouchWalk.frames
              : this.sprites.frames[animName];
    const safeIdx = Math.max(0, Math.min(activeFrames.length - 1, this.frameIndex));
    const frameCanvas = activeFrames[safeIdx] ?? activeFrames[0];

    if (!frameCanvas) return;

    const rawPivot = isFinalAttack
      ? faCfg.meta.pivot
      : isIceRain
        ? rainCfg.character.pivot
        : isIceAttack
          ? iceCfg.character.pivot
          : isAttack
            ? attackCfg.serangan.pivot
            : isCrouchWalk
              ? cwCfg.pivot
              : this.sprites.config.pivot;
    const rawW = isFinalAttack
      ? faCfg.meta.frameWidth
      : isIceRain
        ? rainCfg.character.frameWidth
        : isIceAttack
          ? iceCfg.character.frameWidth
          : isAttack
            ? attackCfg.serangan.lebarFrame
            : isCrouchWalk
              ? cwCfg.lebarFrame
              : this.sprites.config.frameWidth;
    const rawH = isFinalAttack
      ? faCfg.meta.frameHeight
      : isIceRain
        ? rainCfg.character.frameHeight
        : isIceAttack
          ? iceCfg.character.frameHeight
          : isAttack
            ? attackCfg.serangan.tinggiFrame
            : isCrouchWalk
              ? cwCfg.tinggiFrame
              : this.sprites.config.frameHeight;

    const pivotX = Math.round(rawPivot[0] * scale);
    const pivotY = Math.round(rawPivot[1] * scale);
    const drawW = Math.round(rawW * scale);
    const drawH = Math.round(rawH * scale);

    const bodyOffsetY = isIceAttack
      ? Math.round((iceCfg.character.bodyOffsetY?.[String(safeIdx)] ?? 0) * scale)
      : 0;

    const screenX = Math.round(this.px - this.camX);
    const screenY = Math.round(this.py);
    const drawScreenY = screenY + bodyOffsetY;

    // Subtle ground shadow directly under pivot
    if (this.grounded) {
      ctx.fillStyle = 'rgba(18, 28, 22, 0.34)';
      const shadowW = bodyOffsetY < -20 ? 20 : 30;
      ctx.fillRect(screenX - Math.round(shadowW / 2), screenY - 2, shadowW, 4);
    }

    // Blink on invulnerability (keep player solid during Final Attack & Ice Attack & Ice Rain spectacle)
    const blinkHide =
      !this.finalAttackActive &&
      !this.iceRainActive &&
      !this.iceAttackActive &&
      this.invulnTimer > 0 &&
      Math.floor(this.invulnTimer * 16) % 2 === 0;
    if (!blinkHide) {
      ctx.save();
      ctx.translate(screenX, drawScreenY);
      if (this.facing === 'left') {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(frameCanvas, -pivotX, -pivotY, drawW, drawH);

      // Extend red fire beam seamlessly to screen edge on Final Attack beamExtension frame (frame 7)
      if (isFinalAttack && safeIdx === faCfg.beamExtension.frame) {
        const beamExt = faCfg.beamExtension;
        const extStartX = Math.round(beamExt.offset.x * scale);
        const extY = Math.round(beamExt.offset.y * scale);
        const extH = Math.round(beamExt.height * scale);
        const minZoom = Math.max(0.5, Math.min(1, this.camZoom));
        const extW = Math.ceil(this.viewW / minZoom) + 420;
        ctx.drawImage(
          frameCanvas,
          beamExt.sx,
          0,
          beamExt.width,
          beamExt.height,
          extStartX,
          extY,
          extW,
          extH,
        );
      }
      ctx.restore();
    }

    // Protective Shield Pixel Barrier
    if (this.shieldTimer > 0) {
      const expiringBlink =
        this.shieldTimer < 0.75 && Math.floor(this.shieldTimer * 18) % 2 === 0;
      if (!expiringBlink) {
        const bodyH = this.crouching ? CROUCH_H : STAND_H;
        const halfW = 34;
        const halfH = Math.round(bodyH * 0.56);
        const cy = screenY - Math.round(bodyH * 0.5) + bodyOffsetY;
        const pulse = Math.round(Math.sin(this.simTime * 10) * 2);
        const rw = halfW + pulse;
        const rh = halfH + pulse;
        const bright = this.shieldFlashTimer > 0;

        ctx.save();
        // Translucent arcane shield interior
        ctx.fillStyle = bright
          ? 'rgba(204, 251, 241, 0.38)'
          : 'rgba(45, 212, 191, 0.16)';
        ctx.fillRect(screenX - rw + 4, cy - rh + 4, (rw - 4) * 2, (rh - 4) * 2);

        // Stepped pixel octagon barrier outline
        const borderCol = bright ? '#ffffff' : '#5eead4';
        const trimCol = bright ? '#fef08a' : '#2dd4bf';
        ctx.fillStyle = borderCol;
        // Top & bottom beveled caps
        ctx.fillRect(screenX - rw + 10, cy - rh, (rw - 10) * 2, 3);
        ctx.fillRect(screenX - rw + 10, cy + rh - 3, (rw - 10) * 2, 3);
        ctx.fillRect(screenX - rw + 5, cy - rh + 3, 6, 3);
        ctx.fillRect(screenX + rw - 11, cy - rh + 3, 6, 3);
        ctx.fillRect(screenX - rw + 5, cy + rh - 6, 6, 3);
        ctx.fillRect(screenX + rw - 11, cy + rh - 6, 6, 3);
        // Side barrier walls
        ctx.fillRect(screenX - rw, cy - rh + 6, 3, (rh - 6) * 2);
        ctx.fillRect(screenX + rw - 3, cy - rh + 6, 3, (rh - 6) * 2);

        // Orbiting barrier runes
        for (let r = 0; r < 2; r++) {
          const ang = this.simTime * 5.2 + r * Math.PI;
          const ox = Math.round(screenX + Math.cos(ang) * (rw + 3));
          const oy = Math.round(cy + Math.sin(ang) * (rh * 0.65));
          ctx.fillStyle = trimCol;
          ctx.fillRect(ox - 3, oy - 3, 6, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ox - 1, oy - 1, 2, 2);
        }
        ctx.restore();
      }
    }

    // Debug Overlays: Hitbox & Pivot
    if (this.debugOpts.showHitbox) {
      const w = this.crouching ? CROUCH_W : STAND_W;
      const h = this.crouching ? CROUCH_H : STAND_H;
      ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
      ctx.fillRect(screenX - w / 2, screenY - h, w, h);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.strokeRect(screenX - w / 2, screenY - h, w, h);

      const faBeam = this.getFinalAttackWorldHitbox();
      if (faBeam) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(
          Math.round(faBeam.left - this.camX),
          Math.round(faBeam.top),
          Math.round(faBeam.width),
          Math.round(faBeam.height),
        );
        ctx.strokeStyle = '#ef4444';
        ctx.strokeRect(
          Math.round(faBeam.left - this.camX),
          Math.round(faBeam.top),
          Math.round(faBeam.width),
          Math.round(faBeam.height),
        );
      }
    }

    if (this.debugOpts.showPivot) {
      const boxX = this.facing === 'right' ? screenX - pivotX : screenX - (drawW - pivotX);
      const boxY = drawScreenY - pivotY;

      // Frame Boundary
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isIceAttack ? '#38bdf8' : isAttack ? '#fb923c' : '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(boxX, boxY, drawW, drawH);
      ctx.restore();

      // Ground contact line at pivot Y
      ctx.fillStyle = '#facc15';
      ctx.fillRect(boxX, screenY, drawW, 2);

      // Pivot crosshair
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(screenX - 10, drawScreenY - 1, 20, 2);
      ctx.fillRect(screenX - 1, drawScreenY - 10, 2, 20);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(screenX - 2, drawScreenY - 2, 4, 4);

      // If attack animation, also show scaled projectile spawn offset
      if (isAttack) {
        const dir = this.facing === 'right' ? 1 : -1;
        const shotX = Math.round(screenX + dir * attackCfg.serangan.tembak.offset[0] * scale);
        const shotY = Math.round(screenY + attackCfg.serangan.tembak.offset[1] * scale);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(shotX - 5, shotY - 5, 10, 10);
      }

      // Label tag
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(screenX + 12, drawScreenY - 24, 124, 18);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText(`PIVOT [${pivotX},${pivotY}]`, screenX + 16, drawScreenY - 11);
    }
  }

  private emitHudSnapshot() {
    const collected = this.level.collectibles.filter((c) => c.collected).length;
    const progress = this.boss
      ? Math.max(0, Math.min(100, Math.round(((this.boss.maxHp - this.boss.hp) / this.boss.maxHp) * 100)))
      : Math.max(0, Math.min(100, Math.round((this.px / this.level.goalX) * 100)));
    this.callbacks.onHudUpdate({
      loopCount: this.loopCount,
      highestLevel: this.highestLevel,
      score: this.score,
      energy: this.energy,
      maxEnergy: this.maxEnergy,
      relics: collected,
      totalRelics: this.level.collectibles.length,
      progressPct: progress,
      elapsedSeconds: Math.floor(this.elapsedRunTime),
      checkpointIndex: this.checkpointIndex,
      defeatedHazards: this.defeatedHazards,
      boss: this.boss
        ? {
            kind: this.boss.kind,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            defeated: this.boss.anim === 'defeat',
            phase: this.boss.kind === 'final_boss' ? (this.boss.finalPhase ?? 1) : undefined,
          }
        : null,
      iceAttackAvailable: this.canTriggerIceAttack(),
      iceAttackActive: this.iceAttackActive,
      iceAttackCooldown: Number(this.iceAttackCooldown.toFixed(1)),
      iceAttackMaxCooldown: Number(this.getIceCooldownSec().toFixed(1)),
      iceUnlocked: this.isIceUnlocked(),
      shieldAvailable: this.canTriggerShield(),
      shieldActive: this.shieldTimer > 0,
      shieldRemaining: Number(this.shieldTimer.toFixed(1)),
      shieldCooldown: Number(this.shieldCooldown.toFixed(1)),
      shieldMaxCooldown: Number(this.getShieldCooldownSec().toFixed(1)),
      shieldUnlocked: this.isShieldUnlocked(),
      finalAttackVisible: this.trainingMode || (this.isGolemBossBelowThreshold() && (!this.finalAttackUsed || this.finalAttackActive)),
      finalAttackAvailable: this.canTriggerFinalAttack(),
      finalAttackActive: this.finalAttackActive,
      iceRainVisible: this.trainingMode || (this.isGolemBossBelowThreshold() && (!this.iceRainUsed || this.iceRainActive)),
      iceRainAvailable: this.canTriggerIceRain(),
      iceRainActive: this.iceRainActive,
      attackLocked: this.isActionInputLocked(),
      magicLevels: { ...this.magicLevels },
      isBonusLevel: Boolean(this.level.isBonusLevel),
      isTrainingArena: this.trainingMode,
      pendingMagicUpgrade: this.pendingMagicUpgrade,
      lastUpgradedMagic: this.lastUpgradedMagic,
      boltAssistUnlocked: this.isBoltAssistUnlocked(),
      boltAssistAvailable: this.canTriggerBoltAssist(),
      boltAssistActive: this.boltAssistActive,
      boltAssistRemaining: this.boltAssistActive
        ? Number(Math.max(0, BOLT_ASSIST_DURATION_SEC - this.boltAssistTimer).toFixed(1))
        : 0,
      boltAssistCooldown: Number(this.boltAssistCooldown.toFixed(1)),
      boltAssistMaxCooldown: Number(this.getBoltAssistCooldownSec().toFixed(1)),
      boltDefeatedHold: this.boltDefeatedHold,
      isFinalLevel: this.level.bossKind === 'final_boss' && !this.trainingMode,
      boltCompanionMode: this.isFinalBossCompanionMode(),
      homeCrystalDropped: Boolean(this.homeCrystal),
      homeCrystalCollected: Boolean(this.homeCrystal?.collected),
      finalBossEndingHold: this.finalBossEndingHold,
    });
  }

  private emitDebugSnapshot() {
    const anim = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;
    const isFinalAttack = anim === 'finalAttack';
    const isIceRain = anim === 'hujanEs';
    const isIceAttack = anim === 'seranganEs';
    const isAttack = anim === 'serangan';
    const isCrouchWalk = anim === 'jongkokJalan';
    const faCfg = this.sprites.finalAttack.config;
    const rainCfg = this.sprites.iceRain.config;
    const iceCfg = this.sprites.iceAttack.config;
    const attackCfg = this.sprites.attack.config;
    const sDef = attackCfg.serangan;
    const cwCfg = this.sprites.crouchWalk.config;
    const cwAnim = cwCfg.animasi.jongkokJalan;
    const baseDef =
      !isFinalAttack && !isIceRain && !isIceAttack && !isAttack && !isCrouchWalk
        ? this.sprites.config.animations[anim]
        : null;
    const scale = isFinalAttack
      ? PLAYER_SCALE * (faCfg.meta.suggestedScale || 1)
      : isIceRain
        ? PLAYER_SCALE * (rainCfg.meta.suggestedScale || 1.1)
        : isIceAttack
          ? PLAYER_SCALE * (iceCfg.meta.suggestedScale || 1)
          : isAttack
            ? attackCfg.skala * PLAYER_SCALE
            : isCrouchWalk
              ? cwCfg.skala * PLAYER_SCALE
              : PLAYER_SCALE;

    const totalFrames = isFinalAttack
      ? this.sprites.finalAttack.frames.length
      : isIceRain
        ? this.sprites.iceRain.characterFrames.length
        : isIceAttack
          ? this.sprites.iceAttack.characterFrames.length
          : isAttack
            ? sDef.frames.length
            : isCrouchWalk
              ? this.sprites.crouchWalk.frames.length
              : baseDef!.frames;
    const durMs = isFinalAttack
      ? (this.finalAttackDurationsMs[this.frameIndex] ?? 240)
      : isIceRain
        ? (this.iceRainDurationsMs[this.frameIndex] ?? 240)
        : isIceAttack
          ? (this.iceAttackDurationsMs[this.frameIndex] ?? 180)
          : isAttack
            ? (sDef.frames[this.frameIndex]?.durasiMs ?? 120)
            : isCrouchWalk
              ? Math.round(1000 / cwAnim.fps)
              : Math.round(1000 / baseDef!.fps);
    const fps = isFinalAttack || isIceRain || isIceAttack || isAttack
      ? Math.round(1000 / durMs)
      : isCrouchWalk
        ? cwAnim.fps
        : baseDef!.fps;
    const loop = isFinalAttack
      ? faCfg.animation.loop
      : isIceRain
        ? rainCfg.character.loop
        : isIceAttack
          ? iceCfg.character.loop
          : isAttack
            ? sDef.loop
            : isCrouchWalk
              ? cwAnim.loop
              : baseDef!.loop;

    const rawPivot = isFinalAttack
      ? faCfg.meta.pivot
      : isIceRain
        ? rainCfg.character.pivot
        : isIceAttack
          ? iceCfg.character.pivot
          : isAttack
            ? sDef.pivot
            : isCrouchWalk
              ? cwCfg.pivot
              : this.sprites.config.pivot;
    const rawW = isFinalAttack
      ? faCfg.meta.frameWidth
      : isIceRain
        ? rainCfg.character.frameWidth
        : isIceAttack
          ? iceCfg.character.frameWidth
          : isAttack
            ? sDef.lebarFrame
            : isCrouchWalk
              ? cwCfg.lebarFrame
              : this.sprites.config.frameWidth;
    const rawH = isFinalAttack
      ? faCfg.meta.frameHeight
      : isIceRain
        ? rainCfg.character.frameHeight
        : isIceAttack
          ? iceCfg.character.frameHeight
          : isAttack
            ? sDef.tinggiFrame
            : isCrouchWalk
              ? cwCfg.tinggiFrame
              : this.sprites.config.frameHeight;

    this.callbacks.onDebugUpdate({
      loopCount: this.loopCount,
      anim,
      frameIndex: this.frameIndex,
      totalFrames,
      fps,
      loop,
      facing: this.facing,
      x: Math.round(this.px),
      y: Math.round(this.py),
      vx: Math.round(this.vx),
      vy: Math.round(this.vy),
      grounded: this.grounded,
      crouching: this.crouching,
      pivot: [Math.round(rawPivot[0] * scale), Math.round(rawPivot[1] * scale)],
      frameWidth: Math.round(rawW * scale),
      frameHeight: Math.round(rawH * scale),
      cleanedBackground: this.sprites.cleanedBackground,
      activeFireballs: this.fireballs.length,
      attackScale: Number((attackCfg.skala * PLAYER_SCALE).toFixed(2)),
    });
  }
}
