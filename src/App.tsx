/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Flame, Shield, Snowflake, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogueBox } from './components/DialogueBox';
import { GameOverlays } from './components/GameOverlays';
import { LevelSelectModal } from './components/LevelSelectModal';
import { PixelHud } from './components/PixelHud';
import { StoryIntroOverlay } from './components/StoryIntroOverlay';
import { TouchControls } from './components/TouchControls';
import { gameAudio } from './engine/audio';
import { GameEngine } from './engine/GameEngine';
import {
  DEFAULT_MAGIC_LEVELS,
  getSavedProgress,
  resetSavedProgress,
  saveActiveLevelState,
  saveBoltBefriended,
  saveClearedLevel,
  saveMagicLevels,
  updateLanguageInStorage,
} from './engine/progressStorage';
import { loadSpriteAssets } from './engine/spriteLoader';
import {
  TRANSLATIONS,
  type Language,
} from './i18n/translations';
import type { ClearedLevelRecord, GameState, HudSnapshot, MagicUpgradeKind } from './types/game';

const INTRO_SEEN_KEY = 'reruntuhan_langit_intro_seen';

function hasSeenIntro(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore storage restrictions
  }
}

const INITIAL_HUD: HudSnapshot = {
  loopCount: 1,
  highestLevel: 1,
  score: 0,
  energy: 100,
  maxEnergy: 100,
  relics: 0,
  totalRelics: 16,
  progressPct: 0,
  elapsedSeconds: 0,
  checkpointIndex: 0,
  defeatedHazards: 0,
  boss: null,
  iceAttackAvailable: true,
  iceAttackActive: false,
  iceAttackCooldown: 0,
  iceAttackMaxCooldown: 5.0,
  shieldAvailable: true,
  shieldActive: false,
  shieldRemaining: 0,
  shieldCooldown: 0,
  shieldMaxCooldown: 7.5,
  finalAttackVisible: false,
  finalAttackAvailable: false,
  finalAttackActive: false,
  iceRainVisible: false,
  iceRainAvailable: false,
  iceRainActive: false,
  attackLocked: false,
  magicLevels: { ...DEFAULT_MAGIC_LEVELS },
  isBonusLevel: false,
  isTrainingArena: false,
  pendingMagicUpgrade: false,
  lastUpgradedMagic: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [initialLoaded] = useState(() => getSavedProgress());
  const initialLoadedRef = useRef(initialLoaded);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    loopCount: initialLoaded.progress.currentLevel,
    highestLevel: initialLoaded.progress.highestLevel,
    score: initialLoaded.progress.score,
    magicLevels: initialLoaded.progress.magicLevels ?? { ...DEFAULT_MAGIC_LEVELS },
  }));
  const [muted, setMuted] = useState(false);
  const [bgmMuted, setBgmMuted] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('reruntuhan_langit_bgm_muted') === '1';
    } catch {
      return false;
    }
  });
  const [lang, setLang] = useState<Language>(() => initialLoaded.progress.lang);
  const langRef = useRef(lang);
  const [creatorLogo, setCreatorLogo] = useState<HTMLCanvasElement | null>(null);
  const [heroPortrait, setHeroPortrait] = useState<HTMLCanvasElement | null>(null);
  const [clearedLevels, setClearedLevels] = useState<ClearedLevelRecord[]>(
    () => initialLoaded.progress.clearedLevels,
  );
  const [levelMenuOpen, setLevelMenuOpen] = useState(false);
  const levelMenuOpenRef = useRef(levelMenuOpen);
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyStartsGame, setStoryStartsGame] = useState(false);
  const storyOpenRef = useRef(storyOpen);
  const [activeDialogueKey, setActiveDialogueKey] = useState<string | null>(null);
  const dialogueOpenRef = useRef(false);
  const seenDialoguesRef = useRef<Set<string>>(new Set());
  const pendingUpgradeRef = useRef(false);
  const [boltBefriended, setBoltBefriended] = useState(
    () => initialLoaded.progress.boltBefriended === true,
  );
  const boltBefriendedRef = useRef(boltBefriended);

  useEffect(() => {
    boltBefriendedRef.current = boltBefriended;
  }, [boltBefriended]);

  useEffect(() => {
    pendingUpgradeRef.current = hud.pendingMagicUpgrade;
  }, [hud.pendingMagicUpgrade]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    levelMenuOpenRef.current = levelMenuOpen;
    if (levelMenuOpen) {
      engineRef.current?.clearInputs();
    }
  }, [levelMenuOpen]);

  useEffect(() => {
    storyOpenRef.current = storyOpen;
    if (storyOpen) {
      engineRef.current?.clearInputs();
    }
  }, [storyOpen]);

  useEffect(() => {
    const isOpen = Boolean(activeDialogueKey);
    dialogueOpenRef.current = isOpen;
    engineRef.current?.setDialoguePaused(isOpen);
  }, [activeDialogueKey]);

  // Trigger in-game JRPG dialogues once per milestone / boss encounter
  useEffect(() => {
    if (!ready || gameState !== 'PLAYING' || hud.isTrainingArena || storyOpen || activeDialogueKey) {
      return;
    }
    const seen = seenDialoguesRef.current;
    const triggerOnce = (key: string) => {
      if (seen.has(key)) return false;
      seen.add(key);
      setActiveDialogueKey(key);
      return true;
    };

    if (hud.boltDefeatedHold) {
      if (triggerOnce('bolt_defeated')) return;
    }
    if (hud.boss && (hud.finalAttackVisible || hud.iceRainVisible)) {
      if (triggerOnce('final_awakening')) return;
    }
    if (hud.boss) {
      if (hud.boss.kind === 'bolt') {
        if (triggerOnce('bolt_intro')) return;
      } else {
        const bossKey = `boss_${hud.boss.kind}`;
        if (triggerOnce(bossKey)) return;
        if (boltBefriendedRef.current) {
          if (triggerOnce('bolt_ally_intro')) return;
        }
      }
    }
    if (hud.loopCount === 1) {
      triggerOnce('level1_start');
    } else if (hud.loopCount === 2) {
      triggerOnce('level2_shield');
    } else if (hud.loopCount === 3) {
      triggerOnce('level3_ice');
    }
  }, [
    ready,
    gameState,
    hud.loopCount,
    hud.isTrainingArena,
    hud.boss,
    hud.boltDefeatedHold,
    hud.finalAttackVisible,
    hud.iceRainVisible,
    storyOpen,
    activeDialogueKey,
  ]);

  const touchOverrideRef = useRef(false);
  const detectMobileTouchDevice = () => {
    if (typeof window === 'undefined') return false;
    const isNarrowMobile = window.innerWidth < 768;
    const hasTouchPoints =
      navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
    const isShortLandscapeTouch = window.innerHeight <= 540 && hasTouchPoints;
    const hasCoarseNoHover =
      window.matchMedia('(pointer: coarse)').matches &&
      window.matchMedia('(hover: none)').matches;
    return isNarrowMobile || isShortLandscapeTouch || hasCoarseNoHover;
  };

  const [showTouchControls, setShowTouchControls] = useState(detectMobileTouchDevice);

  useEffect(() => {
    const syncResponsiveTouchMode = () => {
      if (!touchOverrideRef.current) {
        setShowTouchControls(detectMobileTouchDevice());
      }
    };
    window.addEventListener('resize', syncResponsiveTouchMode);
    window.addEventListener('orientationchange', syncResponsiveTouchMode);
    return () => {
      window.removeEventListener('resize', syncResponsiveTouchMode);
      window.removeEventListener('orientationchange', syncResponsiveTouchMode);
    };
  }, []);

  const t = TRANSLATIONS[lang];

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    updateLanguageInStorage(nextLang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = TRANSLATIONS[lang].pageTitle;
  }, [lang]);

  useEffect(() => {
    gameAudio.setBgmMuted(bgmMuted);
  }, [bgmMuted]);

  useEffect(() => {
    const unlockOnGesture = () => {
      gameAudio.unlock();
    };
    const handleVisibilityChange = () => {
      gameAudio.setBackgroundSuspended(document.hidden || document.visibilityState !== 'visible');
    };
    const handlePageHide = () => {
      gameAudio.setBackgroundSuspended(true);
    };
    const handlePageShow = () => {
      gameAudio.setBackgroundSuspended(document.hidden);
    };
    const handleWindowBlur = () => {
      gameAudio.setBackgroundSuspended(true);
    };
    const handleWindowFocus = () => {
      gameAudio.setBackgroundSuspended(document.hidden);
    };

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('touchend', unlockOnGesture, { passive: true });
    window.addEventListener('click', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    if (document.hidden) {
      gameAudio.setBackgroundSuspended(true);
    }

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('touchend', unlockOnGesture);
      window.removeEventListener('click', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  useEffect(() => {
    let active = true;
    let engine: GameEngine | null = null;
    const bootProgress = initialLoadedRef.current;

    loadSpriteAssets()
      .then((sprites) => {
        if (!active || !canvasRef.current) return;
        setCreatorLogo(sprites.creatorLogoCanvas);
        setHeroPortrait(sprites.frames.idle[0] ?? null);
        engine = new GameEngine(
          canvasRef.current,
          sprites,
          {
            onHudUpdate: (nextHud) => setHud(nextHud),
            onDebugUpdate: () => {},
            onStateChange: (nextState) => setGameState(nextState),
            onLevelCleared: (record) => {
              const updated = saveClearedLevel(record, langRef.current);
              setClearedLevels(updated.clearedLevels);
            },
            onMagicUpgrade: (nextMagic) => {
              if (nextMagic.fire > 1 || nextMagic.ice > 1 || nextMagic.mana > 1) {
                saveMagicLevels(nextMagic, langRef.current);
              }
            },
            onBoltDefeated: () => {
              saveBoltBefriended(true, langRef.current);
              setBoltBefriended(true);
            },
          },
          bootProgress.hasSavedRun
            ? {
                initialLevel: bootProgress.progress.currentLevel,
                initialHighestLevel: bootProgress.progress.highestLevel,
                initialScore: bootProgress.progress.score,
                initialState: 'TITLE_MENU',
                initialMagicLevels: bootProgress.progress.magicLevels,
                initialBoltBefriended: bootProgress.progress.boltBefriended === true,
              }
            : {
                initialMagicLevels: bootProgress.progress.magicLevels,
                initialBoltBefriended: bootProgress.progress.boltBefriended === true,
              },
        );
        engineRef.current = engine;
        engine.start();
        setReady(true);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Gagal memuat aset game.');
      });

    const handleResize = () => {
      engineRef.current?.resizeToContainer();
    };
    window.addEventListener('resize', handleResize);

    const parentEl = canvasRef.current?.parentElement;
    const observer =
      typeof ResizeObserver !== 'undefined' && parentEl
        ? new ResizeObserver(handleResize)
        : null;
    if (observer && parentEl) {
      observer.observe(parentEl);
    }

    return () => {
      active = false;
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
      engine?.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const mapCodeToAction = (
      code: string,
    ): 'left' | 'right' | 'down' | 'jump' | 'attack' | null => {
      switch (code) {
        case 'KeyA':
        case 'ArrowLeft':
          return 'left';
        case 'KeyD':
        case 'ArrowRight':
          return 'right';
        case 'KeyS':
        case 'ArrowDown':
          return 'down';
        case 'Space':
        case 'KeyW':
        case 'ArrowUp':
          return 'jump';
        case 'KeyJ':
        case 'KeyZ':
          return 'attack';
        default:
          return null;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (storyOpenRef.current || dialogueOpenRef.current) return;
      if (levelMenuOpenRef.current) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setLevelMenuOpen(false);
        }
        return;
      }

      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        const st = engine.getState();
        if (st === 'PLAYING') {
          engine.setState('PAUSED');
        } else if (st === 'PAUSED') {
          engine.setState('PLAYING');
        }
        return;
      }

      const st = engine.getState();
      if ((e.code === 'KeyR' || e.code === 'KeyQ') && st === 'PLAYING') {
        if (engine.canTriggerIceAttack()) {
          e.preventDefault();
          engine.triggerIceAttack();
        }
        return;
      }

      if ((e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && st === 'PLAYING') {
        if (engine.canTriggerShield()) {
          e.preventDefault();
          engine.triggerShield();
        }
        return;
      }

      if (e.code === 'KeyF' && st === 'PLAYING') {
        if (engine.canTriggerFinalAttack()) {
          e.preventDefault();
          engine.triggerFinalAttack();
        }
        return;
      }

      if (e.code === 'KeyG' && st === 'PLAYING') {
        if (engine.canTriggerIceRain()) {
          e.preventDefault();
          engine.triggerIceRain();
        }
        return;
      }

      if (e.code === 'KeyB' && st === 'PLAYING') {
        if (engine.canTriggerBoltAssist()) {
          e.preventDefault();
          engine.triggerBoltAssist();
        }
        return;
      }

      if ((e.code === 'Enter' || e.code === 'Space') && st !== 'PLAYING' && st !== 'PAUSED') {
        e.preventDefault();
        seenDialoguesRef.current = new Set();
        setActiveDialogueKey(null);
        if (st === 'LEVEL_COMPLETE') {
          if (pendingUpgradeRef.current) return;
          engine.nextLevel();
        } else {
          engine.restartGame();
        }
        return;
      }

      const action = mapCodeToAction(e.code);
      if (action) {
        e.preventDefault();
        engine.setInputKey(action, true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      const action = mapCodeToAction(e.code);
      if (action) {
        engine.setInputKey(action, false);
      }
    };

    const handleBlur = () => {
      engineRef.current?.clearInputs();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    gameAudio.unlock();
    setMuted((prev) => {
      const next = !prev;
      gameAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleBgm = useCallback(() => {
    gameAudio.unlock();
    setBgmMuted((prev) => {
      const next = !prev;
      gameAudio.setBgmMuted(next);
      try {
        window.localStorage.setItem('reruntuhan_langit_bgm_muted', next ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const handleTogglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const st = engine.getState();
    engine.setState(st === 'PLAYING' ? 'PAUSED' : 'PLAYING');
  }, []);

  const resetDialogueSeen = useCallback(() => {
    seenDialoguesRef.current = new Set();
    setActiveDialogueKey(null);
  }, []);

  const handleStart = useCallback(() => {
    gameAudio.unlock();
    if (!initialLoadedRef.current.hasSavedRun && !hasSeenIntro()) {
      setStoryStartsGame(true);
      setStoryOpen(true);
      return;
    }
    resetDialogueSeen();
    engineRef.current?.restartCurrentLevel();
  }, [resetDialogueSeen]);

  const handleOpenStory = useCallback(() => {
    gameAudio.unlock();
    setStoryStartsGame(false);
    setStoryOpen(true);
  }, []);

  const handleFinishStory = useCallback(() => {
    gameAudio.unlock();
    markIntroSeen();
    setStoryOpen(false);
    if (storyStartsGame) {
      setStoryStartsGame(false);
      resetDialogueSeen();
      engineRef.current?.restartCurrentLevel();
    }
  }, [storyStartsGame, resetDialogueSeen]);

  const handleRetryLevel = useCallback(() => {
    gameAudio.unlock();
    resetDialogueSeen();
    engineRef.current?.restartCurrentLevel();
  }, [resetDialogueSeen]);

  const handleResetProgress = useCallback(() => {
    gameAudio.unlock();
    const fresh = resetSavedProgress(langRef.current);
    resetDialogueSeen();
    setBoltBefriended(false);
    setClearedLevels(fresh.clearedLevels);
    setLevelMenuOpen(false);
    const engine = engineRef.current;
    if (!engine) return;
    const nextTarget: GameState = engine.getState() === 'TITLE_MENU' ? 'TITLE_MENU' : 'PLAYING';
    engine.resetProgress(nextTarget);
  }, [resetDialogueSeen]);

  const handleResume = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.setState('PLAYING');
  }, []);

  const handleTouchAction = useCallback(
    (action: 'left' | 'right' | 'down' | 'jump' | 'attack', pressed: boolean) => {
      gameAudio.unlock();
      engineRef.current?.setInputKey(action, pressed);
    },
    [],
  );

  const handleTriggerIceAttack = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.triggerIceAttack();
  }, []);

  const handleTriggerShield = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.triggerShield();
  }, []);

  const handleTriggerFinalAttack = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.triggerFinalAttack();
  }, []);

  const handleTriggerIceRain = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.triggerIceRain();
  }, []);

  const handleTriggerBoltAssist = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.triggerBoltAssist();
  }, []);

  const handleStartTraining = useCallback(() => {
    gameAudio.unlock();
    setLevelMenuOpen(false);
    engineRef.current?.startTrainingArena();
  }, []);

  const handleExitTraining = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.exitTrainingArena();
  }, []);

  const handleResetTraining = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.resetTrainingTarget();
  }, []);

  const handleCycleTrainingBoss = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.cycleTrainingBoss();
  }, []);

  const handleNextLevel = useCallback(() => {
    gameAudio.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    resetDialogueSeen();
    saveActiveLevelState(hud.loopCount + 1, hud.score, langRef.current, hud.magicLevels);
    engine.nextLevel();
  }, [hud.loopCount, hud.score, hud.magicLevels, resetDialogueSeen]);

  const handleSelectLevel = useCallback(
    (level: number) => {
      gameAudio.unlock();
      setLevelMenuOpen(false);
      resetDialogueSeen();
      saveActiveLevelState(level, hud.score, langRef.current, hud.magicLevels);
      engineRef.current?.startAtLevel(level);
    },
    [hud.score, hud.magicLevels, resetDialogueSeen],
  );

  const handleUpgradeMagic = useCallback((kind: MagicUpgradeKind) => {
    gameAudio.unlock();
    engineRef.current?.upgradeMagic(kind);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#58a4e6]">
      {/* Isolated Pixel-Art Game Canvas */}
      <canvas
        ref={canvasRef}
        className="pixelated block h-full w-full"
        aria-label="Kanvas Game Platformer 2D Pixel Art"
      />

      {/* Loading / Error State */}
      {!ready && !loadError ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b2432]/90">
          <span className="font-pixel text-sm text-[#ffd866]">{t.loadingAssets}</span>
        </div>
      ) : null}

      {loadError ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b2432] p-6 text-center">
          <div className="pixel-panel max-w-md p-6">
            <h2 className="font-pixel text-base text-[#ff7357]">{t.loadErrorTitle}</h2>
            <p className="mt-2 text-sm text-slate-300">{loadError}</p>
          </div>
        </div>
      ) : null}

      {/* World-Matched HUD */}
      {ready && (
        <PixelHud
          hud={hud}
          gameState={gameState}
          lang={lang}
          muted={muted}
          bgmMuted={bgmMuted}
          showTouchControls={showTouchControls}
          onChangeLang={handleChangeLang}
          onToggleMute={handleToggleMute}
          onToggleBgm={handleToggleBgm}
          onToggleTouch={() => {
            touchOverrideRef.current = true;
            setShowTouchControls((v) => !v);
          }}
          onTogglePause={handleTogglePause}
          onRetryLevel={handleRetryLevel}
          onResetTraining={handleResetTraining}
          onCycleTrainingBoss={handleCycleTrainingBoss}
          onExitTraining={handleExitTraining}
        />
      )}

      {/* On-Screen Touch Controls (unified translucent thumb-zone layout) */}
      {ready && gameState === 'PLAYING' && showTouchControls ? (
        <TouchControls
          key={`${hud.loopCount}-${hud.isTrainingArena ? 't' : 'r'}`}
          lang={lang}
          attackLocked={hud.attackLocked}
          shieldAvailable={hud.shieldAvailable}
          shieldActive={hud.shieldActive}
          shieldRemaining={hud.shieldRemaining}
          shieldCooldown={hud.shieldCooldown}
          shieldMaxCooldown={hud.shieldMaxCooldown}
          shieldUnlocked={hud.shieldUnlocked ?? true}
          iceAttackAvailable={hud.iceAttackAvailable}
          iceAttackCooldown={hud.iceAttackCooldown}
          iceAttackMaxCooldown={hud.iceAttackMaxCooldown}
          iceUnlocked={hud.iceUnlocked ?? true}
          finalAttackVisible={hud.finalAttackVisible}
          finalAttackAvailable={hud.finalAttackAvailable}
          onTriggerFinalAttack={handleTriggerFinalAttack}
          iceRainVisible={hud.iceRainVisible}
          iceRainAvailable={hud.iceRainAvailable}
          onTriggerIceRain={handleTriggerIceRain}
          boltAssistUnlocked={hud.boltAssistUnlocked ?? false}
          boltAssistAvailable={hud.boltAssistAvailable ?? false}
          boltAssistActive={hud.boltAssistActive ?? false}
          boltAssistRemaining={hud.boltAssistRemaining ?? 0}
          boltAssistCooldown={hud.boltAssistCooldown ?? 0}
          boltAssistMaxCooldown={hud.boltAssistMaxCooldown ?? 14}
          onTriggerBoltAssist={handleTriggerBoltAssist}
          onAction={handleTouchAction}
          onTriggerShield={handleTriggerShield}
          onTriggerIceAttack={handleTriggerIceAttack}
        />
      ) : null}

      {ready && gameState === 'PLAYING' && !showTouchControls && (hud.finalAttackVisible || hud.iceRainVisible) ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-25 flex items-center justify-center gap-3 px-3">
          {hud.finalAttackVisible ? (
            <button
              type="button"
              disabled={!hud.finalAttackAvailable || hud.attackLocked}
              aria-label={t.finalAttackAria}
              onClick={handleTriggerFinalAttack}
              className={`pixel-btn pointer-events-auto flex items-center gap-2 border-2 px-4 py-2.5 whitespace-nowrap shrink-0 transition-opacity ${
                !hud.finalAttackAvailable || hud.attackLocked
                  ? 'border-[#475569] bg-[#1e293b]/90 text-slate-300 opacity-60 cursor-not-allowed'
                  : 'border-[#fff3b0] bg-[#dc2626]/85 text-[#fff8e1] shadow-[0_4px_0_#7f1d1d] hover:bg-[#ef4444] active:translate-y-0.5'
              }`}
            >
              <Flame className="h-4 w-4 text-[#ffd866]" />
              <span className="font-pixel text-[11px] tracking-wide uppercase">
                {t.finalAttackBtn}
              </span>
              <span className="hidden bg-[#7f1d1d]/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fef08a] sm:inline">
                F
              </span>
            </button>
          ) : null}

          {hud.iceRainVisible ? (
            <button
              type="button"
              disabled={!hud.iceRainAvailable || hud.attackLocked}
              aria-label={t.iceRainAttackAria}
              onClick={handleTriggerIceRain}
              className={`pixel-btn pointer-events-auto flex items-center gap-2 border-2 px-4 py-2.5 whitespace-nowrap shrink-0 transition-opacity ${
                !hud.iceRainAvailable || hud.attackLocked
                  ? 'border-[#475569] bg-[#1e293b]/90 text-slate-300 opacity-60 cursor-not-allowed'
                  : 'border-[#bae6fd] bg-[#0284c7]/85 text-[#f0f9ff] shadow-[0_4px_0_#075985] hover:bg-[#0ea5e9] active:translate-y-0.5'
              }`}
            >
              <Snowflake className="h-4 w-4 text-[#bae6fd]" />
              <span className="font-pixel text-[11px] tracking-wide uppercase">
                {t.iceRainAttackBtn}
              </span>
              <span className="hidden bg-[#0c4a6e]/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#bae6fd] sm:inline">
                G
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {ready && gameState === 'PLAYING' && !showTouchControls ? (
        <>
          <div className="pointer-events-none fixed left-4 bottom-4 z-20 hidden md:block">
            <span className="font-mono-tabular text-xs font-medium text-[#fff8e1]/90 drop-shadow-[0_1.5px_0_rgba(12,16,26,0.95)]">
              {t.controlsHint}
            </span>
          </div>
          <div className="pointer-events-none fixed right-4 bottom-4 z-20 flex items-center gap-2.5">
            {hud.boltAssistUnlocked ? (
            <button
              type="button"
              disabled={!hud.boltAssistAvailable}
              aria-label={t.boltAssistAria}
              onClick={handleTriggerBoltAssist}
              className={`pixel-btn pointer-events-auto relative overflow-hidden flex h-10 items-center gap-2 px-3.5 text-xs font-bold whitespace-nowrap shrink-0 transition-opacity ${
                hud.boltAssistActive
                  ? 'border-2 border-[#fef08a] bg-[#eab308] text-[#1c1917] shadow-[0_3px_0_#713f12]'
                  : hud.boltAssistAvailable
                    ? 'border-2 border-[#fef08a] bg-[#ca8a04]/95 text-[#fef9c3] shadow-[0_3px_0_#713f12] hover:bg-[#eab308] active:translate-y-0.5'
                    : 'border-2 border-[#475569] bg-[#1e293b]/90 text-slate-300 opacity-75 cursor-not-allowed'
              }`}
            >
              {!hud.boltAssistActive && (hud.boltAssistCooldown ?? 0) > 0 && (hud.boltAssistMaxCooldown ?? 0) > 0 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#facc15]/25 transition-[width] duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (((hud.boltAssistMaxCooldown ?? 14) - (hud.boltAssistCooldown ?? 0)) / (hud.boltAssistMaxCooldown ?? 14)) * 100))}%`,
                  }}
                />
              ) : null}
              <Zap className="relative h-4 w-4 text-[#fef08a]" />
              <span className="relative font-pixel text-[10px]">{t.boltAssistBtn}</span>
              <span
                className={`relative px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold ${
                  hud.boltAssistActive
                    ? 'bg-[#713f12] text-[#fef9c3]'
                    : (hud.boltAssistCooldown ?? 0) > 0
                      ? 'bg-[#0f172a]/70 text-[#fde047]'
                      : 'bg-[#713f12]/80 text-[#fef9c3]'
                }`}
              >
                {hud.boltAssistActive
                  ? `${(hud.boltAssistRemaining ?? 0).toFixed(1)}s`
                  : (hud.boltAssistCooldown ?? 0) > 0
                    ? `${(hud.boltAssistCooldown ?? 0).toFixed(1)}s`
                    : 'B'}
              </span>
            </button>
            ) : null}

            {(hud.shieldUnlocked ?? true) ? (
            <button
              type="button"
              disabled={!hud.shieldAvailable}
              aria-label={t.shieldAria}
              onClick={handleTriggerShield}
              className={`pixel-btn pointer-events-auto relative overflow-hidden flex h-10 items-center gap-2 px-3.5 text-xs font-bold whitespace-nowrap shrink-0 transition-opacity ${
                hud.shieldActive
                  ? 'border-2 border-[#99f6e4] bg-[#0d9488] text-[#f0fdfa] shadow-[0_3px_0_#115e59]'
                  : hud.shieldAvailable
                    ? 'border-2 border-[#5eead4] bg-[#0f766e]/95 text-[#f0fdfa] shadow-[0_3px_0_#134e4a] hover:bg-[#0d9488] active:translate-y-0.5'
                    : 'border-2 border-[#475569] bg-[#1e293b]/90 text-slate-300 opacity-75 cursor-not-allowed'
              }`}
            >
              {!hud.shieldActive && hud.shieldCooldown > 0 && hud.shieldMaxCooldown > 0 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#2dd4bf]/25 transition-[width] duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, ((hud.shieldMaxCooldown - hud.shieldCooldown) / hud.shieldMaxCooldown) * 100))}%`,
                  }}
                />
              ) : null}
              <Shield className="relative h-4 w-4 text-[#ccfbf1]" />
              <span className="relative font-pixel text-[10px]">{t.shieldBtn}</span>
              <span
                className={`relative px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold ${
                  hud.shieldActive
                    ? 'bg-[#115e59] text-[#fef08a]'
                    : hud.shieldCooldown > 0
                      ? 'bg-[#0f172a]/70 text-[#5eead4]'
                      : 'bg-[#134e4a]/80 text-[#ccfbf1]'
                }`}
              >
                {hud.shieldActive
                  ? `${hud.shieldRemaining.toFixed(1)}s`
                  : hud.shieldCooldown > 0
                    ? `${hud.shieldCooldown.toFixed(1)}s`
                    : 'K / Shift'}
              </span>
            </button>
            ) : null}

            {(hud.iceUnlocked ?? true) ? (
            <button
              type="button"
              disabled={!hud.iceAttackAvailable}
              aria-label={t.iceAttackAria}
              onClick={handleTriggerIceAttack}
              className={`pixel-btn pointer-events-auto relative overflow-hidden flex h-10 items-center gap-2 px-3.5 text-xs font-bold whitespace-nowrap shrink-0 transition-opacity ${
                hud.iceAttackAvailable
                  ? 'border-2 border-[#bae6fd] bg-[#0284c7]/95 text-[#f0f9ff] shadow-[0_3px_0_#0c4a6e] hover:bg-[#0ea5e9] active:translate-y-0.5'
                  : 'border-2 border-[#475569] bg-[#1e293b]/90 text-slate-300 opacity-75 cursor-not-allowed'
              }`}
            >
              {hud.iceAttackCooldown > 0 && hud.iceAttackMaxCooldown > 0 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#38bdf8]/25 transition-[width] duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, ((hud.iceAttackMaxCooldown - hud.iceAttackCooldown) / hud.iceAttackMaxCooldown) * 100))}%`,
                  }}
                />
              ) : null}
              <Snowflake className="relative h-4 w-4 text-[#e0f2fe]" />
              <span className="relative font-pixel text-[10px]">{t.iceAttackBtn}</span>
              <span
                className={`relative px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold ${
                  hud.iceAttackCooldown > 0
                    ? 'bg-[#0f172a]/70 text-[#7dd3fc]'
                    : 'bg-[#0c4a6e]/80 text-[#e0f2fe]'
                }`}
              >
                {hud.iceAttackCooldown > 0
                  ? `${hud.iceAttackCooldown.toFixed(1)}s`
                  : 'R / Q'}
              </span>
            </button>
            ) : null}

            <button
              type="button"
              disabled={hud.attackLocked}
              aria-label={t.attackLabel}
              onClick={() => handleTouchAction('attack', true)}
              className={`pixel-btn pointer-events-auto flex h-10 items-center gap-1.5 px-4 text-xs font-bold text-[#fff8e1] whitespace-nowrap shrink-0 transition-opacity ${
                hud.attackLocked
                  ? 'bg-[#c94324]/45 opacity-55 cursor-not-allowed'
                  : 'bg-[#c94324]/90 hover:bg-[#ea580c] active:translate-y-0.5'
              }`}
            >
              <Flame className="h-4 w-4" />
              <span className="font-pixel text-[10px]">{t.attackLabel}</span>
              <span className="bg-[#7c2d12]/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fed7aa]">
                J / Z
              </span>
            </button>
          </div>
        </>
      ) : null}

      {/* Game Shell Overlays (Title, Pause, Level Complete, Game Over) */}
      {ready && (
        <GameOverlays
          gameState={gameState}
          hud={hud}
          lang={lang}
          creatorLogo={creatorLogo}
          clearedLevelsCount={clearedLevels.length}
          hasSavedProgress={
            clearedLevels.length > 0 ||
            hud.highestLevel > 1 ||
            hud.score > 0 ||
            hud.magicLevels.fire > 1 ||
            hud.magicLevels.ice > 1 ||
            hud.magicLevels.mana > 1
          }
          bgmMuted={bgmMuted}
          onToggleBgm={handleToggleBgm}
          onChangeLang={handleChangeLang}
          onStart={handleStart}
          onResume={handleResume}
          onNextLevel={handleNextLevel}
          onRetryLevel={handleRetryLevel}
          onResetProgress={handleResetProgress}
          onOpenLevelSelect={() => setLevelMenuOpen(true)}
          onUpgradeMagic={handleUpgradeMagic}
          onStartTraining={handleStartTraining}
          onExitTraining={handleExitTraining}
          onOpenStory={handleOpenStory}
        />
      )}

      {/* Cleared Levels Replay Menu */}
      {ready && (
        <LevelSelectModal
          open={levelMenuOpen}
          lang={lang}
          gameState={gameState}
          currentLevel={hud.loopCount}
          highestLevel={hud.highestLevel}
          score={hud.score}
          clearedLevels={clearedLevels}
          onSelectLevel={handleSelectLevel}
          onResetProgress={handleResetProgress}
          onClose={() => setLevelMenuOpen(false)}
        />
      )}
      {/* Story Intro Cutscene Overlay */}
      <StoryIntroOverlay
        open={storyOpen}
        lang={lang}
        onComplete={handleFinishStory}
        onSkip={handleFinishStory}
      />

      {/* In-Game JRPG Visual-Novel Dialogue Box */}
      <DialogueBox
        lines={activeDialogueKey ? (t.inGameDialogues[activeDialogueKey] ?? null) : null}
        lang={lang}
        heroPortraitCanvas={heroPortrait}
        onFinish={() => setActiveDialogueKey(null)}
      />
    </main>
  );
}
