import { gameAudio } from './audio';
import { generateLevel, type LevelBlueprint } from './levelData';
import {
  createWorldArtBank,
  drawCollectible,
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
  DebugOptions,
  DebugSnapshot,
  ExplosionEntity,
  FireballEntity,
  GameState,
  HudSnapshot,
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

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onDebugUpdate: (debug: DebugSnapshot) => void;
  onStateChange: (state: GameState) => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sprites: LoadedSpriteAssets;
  private art: WorldArtBank;
  private level: LevelBlueprint;
  private callbacks: EngineCallbacks;

  private viewW = 960;
  private viewH = LOGICAL_HEIGHT;
  private worldOffsetY = 0;

  private gameState: GameState = 'TITLE_MENU';
  private loopCount = 1;
  private levelSeed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private simTime = 0;
  private elapsedRunTime = 0;
  private hitstopTimer = 0;
  private shakeTimer = 0;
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

  // Camera
  private camX = 0;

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

  constructor(canvas: HTMLCanvasElement, sprites: LoadedSpriteAssets, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;

    this.sprites = sprites;
    this.art = createWorldArtBank();
    this.level = generateLevel(this.loopCount, this.levelSeed);
    this.callbacks = callbacks;

    this.resizeToContainer();
    this.resetWorldState('TITLE_MENU');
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
      this.restartFromLevelOne();
      return;
    }
    this.gameState = next;
    this.callbacks.onStateChange(next);
  }

  public restartGame() {
    this.restartFromLevelOne();
  }

  public restartFromLevelOne() {
    this.loopCount = 1;
    this.levelSeed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    this.resetWorldState('PLAYING');
  }

  public nextLevel() {
    this.loopCount += 1;
    this.levelSeed = (Date.now() ^ (this.loopCount * 2654435761) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    this.resetWorldState('PLAYING');
  }

  public triggerFinishOverlay() {
    this.gameState = 'LEVEL_COMPLETE';
    gameAudio.playVictory();
    this.emitHudSnapshot();
    this.emitDebugSnapshot();
    this.callbacks.onStateChange('LEVEL_COMPLETE');
  }

  public setInputKey(action: 'left' | 'right' | 'down' | 'jump' | 'attack', pressed: boolean) {
    if (action === 'jump') {
      if (pressed && !this.input.jumpHeld) {
        this.input.jumpBufferedTimer = 0.13;
      }
      this.input.jumpHeld = pressed;
      return;
    }
    if (action === 'attack') {
      if (pressed) {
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

  private resetWorldState(targetState: GameState) {
    this.level = generateLevel(this.loopCount, this.levelSeed);
    this.px = this.level.spawnX;
    this.py = this.level.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 'right';
    this.grounded = true;
    this.crouching = false;
    this.coyoteTimer = 0.1;
    this.invulnTimer = 0;
    this.energy = this.maxEnergy;
    this.spawnX = this.level.spawnX;
    this.spawnY = this.level.spawnY;
    this.checkpointIndex = 0;
    this.elapsedRunTime = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.particles = [];
    this.fireballs = [];
    this.explosions = [];
    this.defeatedHazards = 0;
    this.attacking = false;
    this.attackShotFired = false;
    this.attackFrameElapsedMs = 0;
    this.currentAnim = 'idle';
    this.animTimer = 0;
    this.frameIndex = 0;
    this.camX = 0;
    this.clearInputs();

    this.gameState = targetState;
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

    if (!this.debugOpts.manualMode) {
      if (this.input.attackBufferedTimer > 0 && !this.attacking) {
        this.input.attackBufferedTimer = 0;
        this.startAttackAnimation();
      }
      this.updatePhysics(dt);
      this.updateWorldInteractions(dt);
    } else {
      // Still allow camera and world animations while testing sprite frames
      this.updateHazards(dt);
    }

    this.updateAnimation(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);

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

    // Determine crouch state (held down on ground, or forced by low archway ceiling)
    const wantsCrouch = this.grounded && this.input.down;
    const forcedCrouch = this.crouching && !this.hasOverheadClearance(this.px, this.py);
    this.crouching = wantsCrouch || forcedCrouch;

    // Horizontal movement
    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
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

    // Coyote time
    if (this.grounded) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Jump execution (coyote + input buffer, blocked if head has no clearance)
    if (this.input.jumpBufferedTimer > 0 && this.coyoteTimer > 0 && this.hasOverheadClearance(this.px, this.py)) {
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
      gameAudio.playLand();
      this.spawnDustBurst(this.px, this.py, 8, '#cbe8b4');
    }

    // Falling into chasm below world
    if (this.py > LOGICAL_HEIGHT + 90) {
      this.applyDamage(25, true);
      return;
    }

    // Select automatic gameplay animation unless attacking
    if (!this.attacking) {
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
          this.level.hazards.splice(hIdx, 1);
          this.defeatedHazards++;
          this.energy = Math.min(this.maxEnergy, this.energy + 10);
          this.hitstopTimer = 0.035;
          this.shakeTimer = 0.14;
          this.shakeMagnitude = 4;
          this.spawnExplosion(fb.x, fb.y, fb.dir);
          this.fireballs.splice(i, 1);
          this.emitHudSnapshot();
          exploded = true;
          break;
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

  private updateAnimation(dt: number) {
    const animName = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;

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
    for (const h of this.level.hazards) {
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
          this.applyDamage(25, false, Math.sign(this.px - h.x) || -1);
          break;
        }
      }
    }

    // Finish Sanctuary Portal
    if (Math.abs(this.px - this.level.goalX) < 52 && Math.abs(this.py - this.level.goalY) < 76) {
      this.gameState = 'LEVEL_COMPLETE';
      gameAudio.playVictory();
      this.spawnDustBurst(this.level.goalX, this.level.goalY - 60, 28, '#ffd95e');
      this.emitHudSnapshot();
      this.emitDebugSnapshot();
      this.callbacks.onStateChange('LEVEL_COMPLETE');
    }
  }

  private applyDamage(amount: number, respawnAtCheckpoint: boolean, knockDir = -1) {
    this.energy = Math.max(0, this.energy - amount);
    this.invulnTimer = 1.25;
    this.hitstopTimer = 0.045;
    this.shakeTimer = 0.24;
    this.shakeMagnitude = 6;
    gameAudio.playHurt();
    this.spawnDustBurst(this.px, this.py - 45, 14, '#ff7357');

    if (this.energy <= 0) {
      this.gameState = 'GAME_OVER';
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

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const decay = this.shakeTimer / 0.24;
      shakeX = Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude * decay);
      shakeY = Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude * decay);
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Sky, Clouds, Floating Islands, Far & Mid Rolling Hills
    drawSkyAndParallax(ctx, this.art, this.camX, this.worldOffsetY, this.viewW, this.viewH, this.simTime);

    // World Space (offset vertically on tall portrait viewports so ground sits comfortably above controls)
    ctx.save();
    ctx.translate(0, this.worldOffsetY);

    // 2. World Props (giant weeping willow trees, stone statues, monoliths, Sanctuary Altar)
    for (const prop of this.level.props) {
      const sx = prop.x - this.camX;
      if (sx > -380 && sx < this.viewW + 380) {
        drawWorldProp(ctx, this.art, prop, this.camX);
      }
    }

    // 3. Platforms & Stone Stairs & Low Archways
    for (const plat of this.level.platforms) {
      if (plat.x + plat.w >= this.camX - 40 && plat.x <= this.camX + this.viewW + 40) {
        drawPlatform(ctx, plat, this.camX);
      }
    }

    // 4. Pixel Flowers along grass tops
    drawFlowers(ctx, this.level.flowers, this.camX, this.simTime);

    // 5. Checkpoints glow runes
    for (const cp of this.level.checkpoints) {
      const sx = Math.round(cp.x - this.camX);
      if (sx > -60 && sx < this.viewW + 60) {
        ctx.fillStyle = cp.activated ? '#5ce1ff' : '#858ca3';
        ctx.fillRect(sx - 5, Math.round(cp.y - 84), 10, 12);
      }
    }

    // 5b. Animated Finish Portal Beacon at Sanctuary Altar
    const goalSx = Math.round(this.level.goalX - this.camX);
    if (goalSx > -120 && goalSx < this.viewW + 120) {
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
      if (c.x > this.camX - 40 && c.x < this.camX + this.viewW + 40) {
        drawCollectible(ctx, c, this.camX, this.simTime);
      }
    }
    for (const h of this.level.hazards) {
      if (h.x > this.camX - 50 && h.x < this.camX + this.viewW + 50) {
        drawHazard(ctx, h, this.camX, this.simTime);
      }
    }

    // 7. Player Sprite (exact pivot placement + horizontal flip around pivot)
    this.drawPlayer(ctx);

    // 7b. Fireball Projectiles & Explosions (bola_api.png / fallback scaled by skala=0.63)
    this.drawProjectiles(ctx);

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

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const animName = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;
    const isAttack = animName === 'serangan';
    const isCrouchWalk = animName === 'jongkokJalan';
    const attackCfg = this.sprites.attack.config;
    const cwCfg = this.sprites.crouchWalk.config;
    const scale = isAttack
      ? attackCfg.skala * PLAYER_SCALE
      : isCrouchWalk
        ? cwCfg.skala * PLAYER_SCALE
        : PLAYER_SCALE;

    const activeFrames = isAttack
      ? this.sprites.attack.seranganFrames
      : isCrouchWalk
        ? this.sprites.crouchWalk.frames
        : this.sprites.frames[animName];
    const safeIdx = Math.max(0, Math.min(activeFrames.length - 1, this.frameIndex));
    const frameCanvas = activeFrames[safeIdx] ?? activeFrames[0];

    if (!frameCanvas) return;

    const rawPivot = isAttack
      ? attackCfg.serangan.pivot
      : isCrouchWalk
        ? cwCfg.pivot
        : this.sprites.config.pivot;
    const rawW = isAttack
      ? attackCfg.serangan.lebarFrame
      : isCrouchWalk
        ? cwCfg.lebarFrame
        : this.sprites.config.frameWidth;
    const rawH = isAttack
      ? attackCfg.serangan.tinggiFrame
      : isCrouchWalk
        ? cwCfg.tinggiFrame
        : this.sprites.config.frameHeight;

    const pivotX = Math.round(rawPivot[0] * scale);
    const pivotY = Math.round(rawPivot[1] * scale);
    const drawW = Math.round(rawW * scale);
    const drawH = Math.round(rawH * scale);

    const screenX = Math.round(this.px - this.camX);
    const screenY = Math.round(this.py);

    // Subtle ground shadow directly under pivot
    if (this.grounded) {
      ctx.fillStyle = 'rgba(18, 28, 22, 0.34)';
      ctx.fillRect(screenX - 15, screenY - 2, 30, 4);
    }

    // Blink on invulnerability
    const blinkHide = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0;
    if (!blinkHide) {
      ctx.save();
      ctx.translate(screenX, screenY);
      if (this.facing === 'left') {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(frameCanvas, -pivotX, -pivotY, drawW, drawH);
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
    }

    if (this.debugOpts.showPivot) {
      const boxX = this.facing === 'right' ? screenX - pivotX : screenX - (drawW - pivotX);
      const boxY = screenY - pivotY;

      // Frame Boundary
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isAttack ? '#fb923c' : '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(boxX, boxY, drawW, drawH);
      ctx.restore();

      // Ground contact line at pivot Y
      ctx.fillStyle = '#facc15';
      ctx.fillRect(boxX, screenY, drawW, 2);

      // Pivot crosshair
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(screenX - 10, screenY - 1, 20, 2);
      ctx.fillRect(screenX - 1, screenY - 10, 2, 20);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(screenX - 2, screenY - 2, 4, 4);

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
      ctx.fillRect(screenX + 12, screenY - 24, 124, 18);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText(`PIVOT [${pivotX},${pivotY}]`, screenX + 16, screenY - 11);
    }
  }

  private emitHudSnapshot() {
    const collected = this.level.collectibles.filter((c) => c.collected).length;
    const progress = Math.max(0, Math.min(100, Math.round((this.px / this.level.goalX) * 100)));
    this.callbacks.onHudUpdate({
      loopCount: this.loopCount,
      energy: this.energy,
      maxEnergy: this.maxEnergy,
      relics: collected,
      totalRelics: this.level.collectibles.length,
      progressPct: progress,
      elapsedSeconds: Math.floor(this.elapsedRunTime),
      checkpointIndex: this.checkpointIndex,
      defeatedHazards: this.defeatedHazards,
    });
  }

  private emitDebugSnapshot() {
    const anim = this.debugOpts.manualMode ? this.debugOpts.forcedAnim : this.currentAnim;
    const isAttack = anim === 'serangan';
    const isCrouchWalk = anim === 'jongkokJalan';
    const attackCfg = this.sprites.attack.config;
    const sDef = attackCfg.serangan;
    const cwCfg = this.sprites.crouchWalk.config;
    const cwAnim = cwCfg.animasi.jongkokJalan;
    const baseDef = !isAttack && !isCrouchWalk ? this.sprites.config.animations[anim] : null;
    const scale = isAttack
      ? attackCfg.skala * PLAYER_SCALE
      : isCrouchWalk
        ? cwCfg.skala * PLAYER_SCALE
        : PLAYER_SCALE;

    const totalFrames = isAttack
      ? sDef.frames.length
      : isCrouchWalk
        ? this.sprites.crouchWalk.frames.length
        : baseDef!.frames;
    const durMs = isAttack
      ? (sDef.frames[this.frameIndex]?.durasiMs ?? 120)
      : isCrouchWalk
        ? Math.round(1000 / cwAnim.fps)
        : Math.round(1000 / baseDef!.fps);
    const fps = isAttack ? Math.round(1000 / durMs) : isCrouchWalk ? cwAnim.fps : baseDef!.fps;
    const loop = isAttack ? sDef.loop : isCrouchWalk ? cwAnim.loop : baseDef!.loop;

    const rawPivot = isAttack ? sDef.pivot : isCrouchWalk ? cwCfg.pivot : this.sprites.config.pivot;
    const rawW = isAttack ? sDef.lebarFrame : isCrouchWalk ? cwCfg.lebarFrame : this.sprites.config.frameWidth;
    const rawH = isAttack ? sDef.tinggiFrame : isCrouchWalk ? cwCfg.tinggiFrame : this.sprites.config.frameHeight;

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
