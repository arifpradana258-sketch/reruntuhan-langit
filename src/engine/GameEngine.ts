import { gameAudio } from './audio';
import { generateLevel, GROUND_Y, type LevelBlueprint } from './levelData';
import {
  createWorldArtBank,
  drawCollectible,
  drawEnemyProjectile,
  drawFlowers,
  drawForegroundFraming,
  drawHazard,
  drawPlatform,
  drawSkyAndParallax,
  drawWorldProp,
  type WorldArtBank,
} from './pixelWorldArt';
import type {
  AnimationName,
  BiomeId,
  BossAnimName,
  BossProjectileEntity,
  ClearedLevelRecord,
  DebugOptions,
  DebugSnapshot,
  EnemyProjectileEntity,
  ExplosionEntity,
  FireballEntity,
  GameState,
  GolemBox,
  Hazard,
  HudSnapshot,
  IceEffectEntity,
  InputState,
  LoadedSpriteAssets,
  Particle,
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
const ICE_ATTACK_COOLDOWN_SEC = 5.0;

interface BossState {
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
  slamHitApplied: boolean;
  slamShakeFired: boolean;
  projectileFired: boolean;
  defeatHoldTimer: number;
  defeatFinished: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onDebugUpdate: (debug: DebugSnapshot) => void;
  onStateChange: (state: GameState) => void;
  onLevelCleared?: (record: ClearedLevelRecord) => void;
}

export interface EngineInitOptions {
  initialLevel?: number;
  initialHighestLevel?: number;
  initialScore?: number;
  initialState?: GameState;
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
  private readonly maxEnergy = 100;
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

  // Final Attack state (final_attack.json)
  private finalAttackActive = false;
  private finalAttackUsed = false;
  private finalAttackFrame = 0;
  private finalAttackElapsedMs = 0;
  private finalAttackHitboxActive = false;
  private finalAttackHitCooldown = 0;
  private finalAttackHitBox: GolemBox | null = null;
  private finalAttackExtendToEdge = false;
  private finalAttackDurationsMs: number[] = [];

  // Ice Attack state (serangan_es.json)
  private iceAttackActive = false;
  private iceAttackFrame = 0;
  private iceAttackElapsedMs = 0;
  private iceAttackCooldown = 0;
  private iceEffects: IceEffectEntity[] = [];
  private iceBossHitCooldown = 0;
  private iceAttackDurationsMs: number[] = [];

  // Stone Golem Boss (every 5th level)
  private boss: BossState | null = null;
  private bossProjectiles: BossProjectileEntity[] = [];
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

    this.resizeToContainer();
    this.resetWorldState(startState);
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

  public restartCurrentLevel() {
    this.score = this.levelStartScore;
    this.levelSeed = this.nextRandomLevelSeed();
    this.resetWorldState('PLAYING');
  }

  public restartFromLevelOne() {
    this.resetProgress('PLAYING');
  }

  public resetProgress(targetState: GameState = 'PLAYING') {
    this.loopCount = 1;
    this.highestLevel = 1;
    this.score = 0;
    this.levelStartScore = 0;
    this.levelSeed = this.nextRandomLevelSeed();
    this.resetWorldState(targetState);
  }

  public nextLevel() {
    this.loopCount += 1;
    this.highestLevel = Math.max(this.highestLevel, this.loopCount);
    this.levelStartScore = this.score;
    this.levelSeed = this.nextRandomLevelSeed();
    this.resetWorldState('PLAYING');
  }

  public startAtLevel(targetLevel: number) {
    this.loopCount = Math.max(1, Math.floor(targetLevel));
    this.highestLevel = Math.max(this.highestLevel, this.loopCount);
    this.levelStartScore = this.score;
    this.levelSeed = this.nextRandomLevelSeed();
    this.resetWorldState('PLAYING');
  }

  public triggerFinishOverlay() {
    if (this.gameState === 'LEVEL_COMPLETE') return;
    this.gameState = 'LEVEL_COMPLETE';
    this.syncBgmMode();
    this.score += 250 * this.loopCount;
    this.highestLevel = Math.max(this.highestLevel, this.loopCount + 1);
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
      (this.iceAttackActive && this.sprites.iceAttack.config.character.lockInput)
    );
  }

  public canTriggerIceAttack(): boolean {
    if (this.gameState !== 'PLAYING' || this.debugOpts.manualMode) return false;
    if (this.iceAttackActive || this.finalAttackActive) return false;
    return this.iceAttackCooldown <= 0;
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
    this.iceAttackCooldown = ICE_ATTACK_COOLDOWN_SEC;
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

  public canTriggerFinalAttack(): boolean {
    if (this.gameState !== 'PLAYING' || !this.boss) return false;
    if (this.boss.anim === 'defeat' || this.boss.hp <= 0) return false;
    if (this.finalAttackUsed || this.finalAttackActive || this.iceAttackActive) return false;
    return this.boss.hp / this.boss.maxHp <= 0.25;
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
    this.shakeTimer = Math.max(this.shakeTimer, durationSec);
    this.shakeDuration = Math.max(this.shakeTimer, durationSec);
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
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
    if (this.level.isBossLevel && this.boss && this.boss.anim !== 'defeat') {
      gameAudio.setBgmMode('boss');
    } else {
      gameAudio.setBgmMode('explore');
    }
  }

  private resetWorldState(targetState: GameState) {
    this.level = generateLevel(this.loopCount, this.levelSeed, this.recentLevelSignatures);
    this.recordLevelSignature(this.level.signature);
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
    this.energy = this.maxEnergy;
    this.spawnX = this.level.spawnX;
    this.spawnY = this.level.spawnY;
    this.checkpointIndex = 0;
    this.elapsedRunTime = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.shakeDuration = 0.24;
    this.shakeMagnitude = 0;
    this.particles = [];
    this.fireballs = [];
    this.explosions = [];
    this.bossProjectiles = [];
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
    this.iceAttackActive = false;
    this.iceAttackFrame = 0;
    this.iceAttackElapsedMs = 0;
    this.iceAttackCooldown = 0;
    this.iceEffects = [];
    this.iceBossHitCooldown = 0;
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
      const bossTier = Math.max(1, Math.floor(this.loopCount / 5));
      const maxHp = 120 + (bossTier - 1) * 45;
      this.boss = {
        x: this.level.bossSpawnX ?? 1040,
        y: this.level.bossSpawnY ?? GROUND_Y,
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
        slamHitApplied: false,
        slamShakeFired: false,
        projectileFired: false,
        defeatHoldTimer: 0,
        defeatFinished: false,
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

    if (this.gameState !== 'PLAYING') {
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
      this.updateIceEffects(dt);
      this.updateFinalAttackCombat(dt);
      this.updateBoss(dt);
      this.updateBossProjectiles(dt);
      this.updateEnemyProjectiles(dt);
    } else {
      // Still allow camera and world animations while testing sprite frames
      this.updateHazards(dt);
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
    if (!this.attacking && !this.finalAttackActive && !this.iceAttackActive) {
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

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.x += fb.dir * bolaDef.kecepatan * dt;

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
          h.hp = Math.max(0, h.hp - 15);
          this.spawnExplosion(fb.x, fb.y, fb.dir);
          this.fireballs.splice(i, 1);

          if (h.hp <= 0) {
            const rewardScore = h.maxHp >= 45 ? 260 : h.maxHp >= 30 ? 200 : 100;
            const rewardEnergy = h.maxHp >= 45 ? 18 : h.maxHp >= 30 ? 14 : 10;
            this.level.hazards.splice(hIdx, 1);
            this.defeatedHazards++;
            this.score += rewardScore;
            this.energy = Math.min(this.maxEnergy, this.energy + rewardEnergy);
            this.hitstopTimer = 0.035;
            this.triggerShake(0.14, 4);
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

      // Check collision with Stone Golem Boss hurtbox
      if (this.boss && this.boss.anim !== 'defeat') {
        const bossDir: 1 | -1 = this.boss.facing === 'right' ? 1 : -1;
        const hurtRect = this.getScaledBossBox(
          this.boss.x,
          this.boss.y,
          bossDir,
          this.sprites.golem.config.hurtbox,
        );
        const closestX = Math.max(hurtRect.left, Math.min(fb.x, hurtRect.right));
        const closestY = Math.max(hurtRect.top, Math.min(fb.y, hurtRect.bottom));
        const dx = fb.x - closestX;
        const dy = fb.y - closestY;
        if (dx * dx + dy * dy <= 22 * 22) {
          this.boss.hp = Math.max(0, this.boss.hp - 15);
          this.boss.hurtFlashTimer = 0.18;
          this.score += 25;
          this.energy = Math.min(this.maxEnergy, this.energy + 6);
          this.hitstopTimer = 0.035;
          this.triggerShake(0.14, 4);
          this.spawnExplosion(fb.x, fb.y, fb.dir);
          this.spawnDustBurst(fb.x, fb.y, 8, '#cbd5e1');
          this.fireballs.splice(i, 1);

          if (this.boss.hp <= 0) {
            this.setBossAnim(this.boss, 'defeat');
            this.boss.vx = 0;
            this.bossProjectiles = [];
            this.defeatedHazards++;
            this.score += 500;
            this.energy = Math.min(this.maxEnergy, this.energy + 25);
            this.triggerShake(0.36, 8);
            this.spawnDustBurst(this.boss.x, this.boss.y - 60 * GOLEM_SCALE, 24, '#ffd95e');
            gameAudio.setBgmMode('silent');
          } else if (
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
            const iceDmg = ef.effect === 'duri_besar' ? 28 : ef.effect === 'duri_sedang' ? 22 : 16;
            h.hp = Math.max(0, h.hp - iceDmg);

            if (h.hp <= 0) {
              const rewardScore = h.maxHp >= 45 ? 280 : h.maxHp >= 30 ? 220 : 120;
              const rewardEnergy = h.maxHp >= 45 ? 16 : h.maxHp >= 30 ? 12 : 8;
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
              this.score += 35;
              this.hitstopTimer = 0.025;
              this.triggerShake(0.11, 3);
              gameAudio.playArmorHit();
              this.spawnDustBurst(h.x, hoverY, 10, '#bae6fd');
            }
            this.emitHudSnapshot();
          }
        }

        // Hit Stone Golem Boss respecting hitCooldown
        if (
          this.boss &&
          this.boss.anim !== 'defeat' &&
          !ef.bossHitApplied &&
          this.iceBossHitCooldown <= 0
        ) {
          const bossDir: 1 | -1 = this.boss.facing === 'right' ? 1 : -1;
          const hurtRect = this.getScaledBossBox(
            this.boss.x,
            this.boss.y,
            bossDir,
            this.sprites.golem.config.hurtbox,
          );
          if (
            hitRect.right > hurtRect.left &&
            hitRect.left < hurtRect.right &&
            hitRect.bottom > hurtRect.top &&
            hitRect.top < hurtRect.bottom
          ) {
            ef.bossHitApplied = true;
            this.iceBossHitCooldown = 0.2;
            const iceDmg = ef.effect === 'duri_besar' ? 28 : ef.effect === 'duri_sedang' ? 22 : 16;
            this.boss.hp = Math.max(0, this.boss.hp - iceDmg);
            this.boss.hurtFlashTimer = 0.24;
            this.score += 65;
            this.energy = Math.min(this.maxEnergy, this.energy + 6);
            this.hitstopTimer = 0.045;
            this.triggerShake(0.22, 6);
            gameAudio.playIceShatter();

            const impactX = Math.max(hurtRect.left, Math.min(hurtRect.right, ef.x));
            const impactY = (hurtRect.top + hurtRect.bottom) * 0.55;
            this.spawnDustBurst(impactX, impactY, 18, '#bae6fd');

            if (this.boss.hp <= 0) {
              this.setBossAnim(this.boss, 'defeat');
              this.boss.vx = 0;
              this.bossProjectiles = [];
              this.defeatedHazards++;
              this.score += 500;
              this.energy = Math.min(this.maxEnergy, this.energy + 25);
              this.triggerShake(0.36, 8);
              this.spawnDustBurst(this.boss.x, this.boss.y - 60 * GOLEM_SCALE, 26, '#7dd3fc');
              gameAudio.setBgmMode('silent');
            } else if (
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

    // Apply Final Attack beam hit to Stone Golem Boss (with hitCooldown guard)
    if (this.boss && this.boss.anim !== 'defeat' && this.finalAttackHitCooldown <= 0) {
      const bossDir: 1 | -1 = this.boss.facing === 'right' ? 1 : -1;
      const hurtRect = this.getScaledBossBox(
        this.boss.x,
        this.boss.y,
        bossDir,
        this.sprites.golem.config.hurtbox,
      );

      if (
        beamRect.right > hurtRect.left &&
        beamRect.left < hurtRect.right &&
        beamRect.bottom > hurtRect.top &&
        beamRect.top < hurtRect.bottom
      ) {
        this.finalAttackHitCooldown = 0.45;
        const damage = Math.max(60, Math.ceil(this.boss.maxHp * 0.35));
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
          this.setBossAnim(this.boss, 'defeat');
          this.boss.vx = 0;
          this.bossProjectiles = [];
          this.defeatedHazards++;
          this.score += 1000;
          this.energy = Math.min(this.maxEnergy, this.energy + 35);
          this.spawnDustBurst(this.boss.x, this.boss.y - 60 * GOLEM_SCALE, 30, '#ffd95e');
          gameAudio.setBgmMode('silent');
        } else if (this.boss.anim === 'idle' || this.boss.anim === 'walk') {
          this.setBossAnim(this.boss, 'hurt');
          this.boss.staggerCooldown = 1.6;
        }
        this.emitHudSnapshot();
      }
    }
  }

  private updateAnimation(dt: number) {
    const animName = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;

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

      const prevX = h.x;
      h.x += h.vx * dt;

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
        this.energy = Math.min(this.maxEnergy, this.energy + (c.kind === 'rune' ? 15 : 8));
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
    const w = box.width * GOLEM_SCALE;
    const h = box.height * GOLEM_SCALE;
    const left =
      dir === 1
        ? originX + box.x * GOLEM_SCALE
        : originX - (box.x + box.width) * GOLEM_SCALE;
    const top = originY + box.y * GOLEM_SCALE;
    return {
      left,
      top,
      right: left + w,
      bottom: top + h,
      width: w,
      height: h,
    };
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
    } else if (nextAnim === 'walk') {
      boss.walkDuration = 1.25 + Math.random() * 0.85;
    }
  }

  private updateBoss(dt: number) {
    const boss = this.boss;
    if (!boss || this.gameState !== 'PLAYING') return;

    const cfg = this.sprites.golem.config;
    const animDef = cfg.animations[boss.anim];
    const bossTier = Math.max(1, Math.floor(this.loopCount / 5));

    if (boss.hurtFlashTimer > 0) {
      boss.hurtFlashTimer = Math.max(0, boss.hurtFlashTimer - dt);
    }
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
          !this.iceAttackActive &&
          !boss.defeatFinished
        ) {
          boss.defeatFinished = true;
          this.spawnDustBurst(boss.x, boss.y - 40, 26, '#ffd95e');
          this.triggerFinishOverlay();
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
        const baseChaseSpeed = (118 + (bossTier - 1) * 14) * GOLEM_SCALE * 0.65;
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

  private updateBossProjectiles(dt: number) {
    if (this.gameState !== 'PLAYING' || this.bossProjectiles.length === 0) return;

    const cfg = this.sprites.golem.config;
    const activeW = this.crouching ? CROUCH_W : STAND_W;
    const activeH = this.crouching ? CROUCH_H : STAND_H;
    const pLeft = this.px - activeW / 2;
    const pRight = this.px + activeW / 2;
    const pTop = this.py - activeH;
    const pBottom = this.py;

    for (let i = this.bossProjectiles.length - 1; i >= 0; i--) {
      const proj = this.bossProjectiles[i];
      proj.x += proj.vx * dt;
      proj.vy += proj.gravity * dt;
      proj.y += proj.vy * dt;

      const pCfg = cfg.projectiles[proj.kind];
      const hitRect = this.getScaledBossBox(proj.x, proj.y, proj.dir, pCfg.hitbox);

      // Hit player
      if (
        pRight > hitRect.left &&
        pLeft < hitRect.right &&
        pBottom > hitRect.top &&
        pTop < hitRect.bottom
      ) {
        if (this.invulnTimer <= 0) {
          this.applyDamage(proj.kind === 'boulder' ? 25 : 20, false, proj.dir);
        }
        this.spawnDustBurst(
          proj.x,
          proj.y,
          12,
          proj.kind === 'laser' ? '#67e8f9' : '#a8a29e',
        );
        this.bossProjectiles.splice(i, 1);
        continue;
      }

      // Boulder impacts actual arena ground / solid surfaces
      const arenaGroundY = this.boss?.y ?? this.level.platforms[0]?.y ?? GROUND_Y;
      if (proj.kind === 'boulder' && hitRect.bottom >= arenaGroundY) {
        gameAudio.playLand();
        this.spawnDustBurst(proj.x, arenaGroundY - 4, 12, '#a8a29e');
        this.bossProjectiles.splice(i, 1);
        continue;
      }

      // World boundary cleanup
      if (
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

    // 6. Collectibles & Hazards
    for (const c of this.level.collectibles) {
      if (c.x > this.camX - 320 && c.x < this.camX + this.viewW + 320) {
        drawCollectible(ctx, c, this.camX, this.simTime);
      }
    }
    for (const h of this.level.hazards) {
      if (h.x > this.camX - 320 && h.x < this.camX + this.viewW + 320) {
        drawHazard(ctx, h, this.camX, this.simTime);
      }
    }

    // 6b. Stone Golem Boss (every 5th level)
    this.drawBoss(ctx);

    // 7. Player Sprite (exact pivot placement + horizontal flip around pivot)
    this.drawPlayer(ctx);
    this.drawIceEffects(ctx);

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

    // Crisp damage flash without smooth blur
    if (boss.hurtFlashTimer > 0 && Math.floor(boss.hurtFlashTimer * 30) % 2 === 0) {
      ctx.globalAlpha = 0.5;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(frameCanvas, -pivX, -pivY, drawW, drawH);
    }
    ctx.restore();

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

  private drawBossProjectiles(ctx: CanvasRenderingContext2D) {
    if (this.bossProjectiles.length === 0) return;

    const cfg = this.sprites.golem.config;
    const drawW = Math.round(cfg.meta.frameWidth * GOLEM_SCALE);
    const drawH = Math.round(cfg.meta.frameHeight * GOLEM_SCALE);

    for (const proj of this.bossProjectiles) {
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

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const animName = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;
    const isFinalAttack = animName === 'finalAttack';
    const isIceAttack = animName === 'seranganEs';
    const isAttack = animName === 'serangan';
    const isCrouchWalk = animName === 'jongkokJalan';
    const faCfg = this.sprites.finalAttack.config;
    const iceCfg = this.sprites.iceAttack.config;
    const attackCfg = this.sprites.attack.config;
    const cwCfg = this.sprites.crouchWalk.config;
    const scale = isFinalAttack
      ? PLAYER_SCALE * (faCfg.meta.suggestedScale || 1)
      : isIceAttack
        ? PLAYER_SCALE * (iceCfg.meta.suggestedScale || 1)
        : isAttack
          ? attackCfg.skala * PLAYER_SCALE
          : isCrouchWalk
            ? cwCfg.skala * PLAYER_SCALE
            : PLAYER_SCALE;

    const activeFrames = isFinalAttack
      ? this.sprites.finalAttack.frames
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
      : isIceAttack
        ? iceCfg.character.pivot
        : isAttack
          ? attackCfg.serangan.pivot
          : isCrouchWalk
            ? cwCfg.pivot
            : this.sprites.config.pivot;
    const rawW = isFinalAttack
      ? faCfg.meta.frameWidth
      : isIceAttack
        ? iceCfg.character.frameWidth
        : isAttack
          ? attackCfg.serangan.lebarFrame
          : isCrouchWalk
            ? cwCfg.lebarFrame
            : this.sprites.config.frameWidth;
    const rawH = isFinalAttack
      ? faCfg.meta.frameHeight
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

    // Blink on invulnerability (keep player solid during Final Attack & Ice Attack spectacle)
    const blinkHide =
      !this.finalAttackActive &&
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
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            defeated: this.boss.anim === 'defeat',
          }
        : null,
      iceAttackAvailable: this.canTriggerIceAttack(),
      iceAttackActive: this.iceAttackActive,
      iceAttackCooldown: Number(this.iceAttackCooldown.toFixed(1)),
      iceAttackMaxCooldown: ICE_ATTACK_COOLDOWN_SEC,
      finalAttackAvailable: this.canTriggerFinalAttack(),
      finalAttackActive: this.finalAttackActive,
      attackLocked: this.isActionInputLocked(),
    });
  }

  private emitDebugSnapshot() {
    const anim = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;
    const isFinalAttack = anim === 'finalAttack';
    const isIceAttack = anim === 'seranganEs';
    const isAttack = anim === 'serangan';
    const isCrouchWalk = anim === 'jongkokJalan';
    const faCfg = this.sprites.finalAttack.config;
    const iceCfg = this.sprites.iceAttack.config;
    const attackCfg = this.sprites.attack.config;
    const sDef = attackCfg.serangan;
    const cwCfg = this.sprites.crouchWalk.config;
    const cwAnim = cwCfg.animasi.jongkokJalan;
    const baseDef =
      !isFinalAttack && !isIceAttack && !isAttack && !isCrouchWalk
        ? this.sprites.config.animations[anim]
        : null;
    const scale = isFinalAttack
      ? PLAYER_SCALE * (faCfg.meta.suggestedScale || 1)
      : isIceAttack
        ? PLAYER_SCALE * (iceCfg.meta.suggestedScale || 1)
        : isAttack
          ? attackCfg.skala * PLAYER_SCALE
          : isCrouchWalk
            ? cwCfg.skala * PLAYER_SCALE
            : PLAYER_SCALE;

    const totalFrames = isFinalAttack
      ? this.sprites.finalAttack.frames.length
      : isIceAttack
        ? this.sprites.iceAttack.characterFrames.length
        : isAttack
          ? sDef.frames.length
          : isCrouchWalk
            ? this.sprites.crouchWalk.frames.length
            : baseDef!.frames;
    const durMs = isFinalAttack
      ? (this.finalAttackDurationsMs[this.frameIndex] ?? 240)
      : isIceAttack
        ? (this.iceAttackDurationsMs[this.frameIndex] ?? 180)
        : isAttack
          ? (sDef.frames[this.frameIndex]?.durasiMs ?? 120)
          : isCrouchWalk
            ? Math.round(1000 / cwAnim.fps)
            : Math.round(1000 / baseDef!.fps);
    const fps = isFinalAttack || isIceAttack || isAttack
      ? Math.round(1000 / durMs)
      : isCrouchWalk
        ? cwAnim.fps
        : baseDef!.fps;
    const loop = isFinalAttack
      ? faCfg.animation.loop
      : isIceAttack
        ? iceCfg.character.loop
        : isAttack
          ? sDef.loop
          : isCrouchWalk
            ? cwAnim.loop
            : baseDef!.loop;

    const rawPivot = isFinalAttack
      ? faCfg.meta.pivot
      : isIceAttack
        ? iceCfg.character.pivot
        : isAttack
          ? sDef.pivot
          : isCrouchWalk
            ? cwCfg.pivot
            : this.sprites.config.pivot;
    const rawW = isFinalAttack
      ? faCfg.meta.frameWidth
      : isIceAttack
        ? iceCfg.character.frameWidth
        : isAttack
          ? sDef.lebarFrame
          : isCrouchWalk
            ? cwCfg.lebarFrame
            : this.sprites.config.frameWidth;
    const rawH = isFinalAttack
      ? faCfg.meta.frameHeight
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
