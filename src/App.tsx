/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Flame, Shield, Snowflake, Sparkles, Zap } from 'lucide-react';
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
  computeFinalRank,
  countCollectedSeals,
  DEFAULT_MAGIC_LEVELS,
  getSavedProgress,
  resetSavedProgress,
  saveActiveLevelState,
  saveBoltBefriended,
  saveClearedLevel,
  saveLeaderboardEntry,
  saveMagicLevels,
  unlockAllLevelsInStorage,
  updateLanguageInStorage,
  updateLeaderboardEntryName,
} from './engine/progressStorage';
import { loadSpriteAssets } from './engine/spriteLoader';
import {
  TRANSLATIONS,
  type Language,
} from './i18n/translations';
import type {
  ClearedLevelRecord,
  GameState,
  HudSnapshot,
  LeaderboardEntry,
  MagicUpgradeKind,
} from './types/game';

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
  boltCompanionMode: false,
  sealsCollected: 0,
  totalSeals: 5,
  isFinalLevel: false,
  homeCrystalDropped: false,
  homeCrystalCollected: false,
  finalBossEndingHold: false,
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
  const [finalBossPortrait, setFinalBossPortrait] = useState<HTMLCanvasElement | null>(null);
  const [clearedLevels, setClearedLevels] = useState<ClearedLevelRecord[]>(
    () => initialLoaded.progress.clearedLevels,
  );
  const clearedLevelsRef = useRef<ClearedLevelRecord[]>(clearedLevels);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(
    () => initialLoaded.progress.leaderboard ?? [],
  );
  const [lastLeaderboardEntryId, setLastLeaderboardEntryId] = useState<string | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [finalRank, setFinalRank] = useState<'S' | 'A' | 'B' | 'C'>('C');
  const [totalCampaignTime, setTotalCampaignTime] = useState(0);
  const [totalCampaignRelics, setTotalCampaignRelics] = useState(0);
  const [levelMenuOpen, setLevelMenuOpen] = useState(false);
  const [levelSelectTab, setLevelSelectTab] = useState<'levels' | 'leaderboard'>('levels');
  const levelMenuOpenRef = useRef(levelMenuOpen);
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyStartsGame, setStoryStartsGame] = useState(false);
  const storyOpenRef = useRef(storyOpen);
  const [endingStoryOpen, setEndingStoryOpen] = useState(false);
  const endingStoryOpenRef = useRef(endingStoryOpen);
  const [activeDialogueKey, setActiveDialogueKey] = useState<string | null>(null);
  const dialogueOpenRef = useRef(false);
  const seenDialoguesRef = useRef<Set<string>>(new Set());
  const pendingUpgradeRef = useRef(false);
  const [boltBefriended, setBoltBefriended] = useState(
    () => initialLoaded.progress.boltBefriended === true,
  );
  const boltBefriendedRef = useRef(boltBefriended);
  const [cheatBannerOpen, setCheatBannerOpen] = useState(false);
  const cheatBannerTimerRef = useRef<number | null>(null);
  const cheatBufferRef = useRef<string[]>([]);
  const lastCheatKeyAtRef = useRef<number>(0);
  const hudRef = useRef<HudSnapshot>(hud);

  useEffect(() => {
    hudRef.current = hud;
  }, [hud]);

  useEffect(() => {
    clearedLevelsRef.current = clearedLevels;
  }, [clearedLevels]);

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
    endingStoryOpenRef.current = endingStoryOpen;
    if (endingStoryOpen) {
      engineRef.current?.clearInputs();
    }
  }, [endingStoryOpen]);

  useEffect(() => {
    const isOpen = Boolean(activeDialogueKey) || endingStoryOpen;
    dialogueOpenRef.current = isOpen;
    engineRef.current?.setDialoguePaused(isOpen);
  }, [activeDialogueKey, endingStoryOpen]);

  // Trigger in-game JRPG dialogues once per milestone / boss encounter
  useEffect(() => {
    if (!ready || gameState !== 'PLAYING' || hud.isTrainingArena || storyOpen || endingStoryOpen || activeDialogueKey) {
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
      } else if (hud.boss.kind === 'final_boss') {
        if (triggerOnce('final_boss_intro')) return;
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
    endingStoryOpen,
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
        setFinalBossPortrait(sprites.finalBoss?.portraitCanvas ?? null);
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
            onFinalBossPhase2: () => {
              if (!seenDialoguesRef.current.has('final_boss_phase2')) {
                seenDialoguesRef.current.add('final_boss_phase2');
                setActiveDialogueKey('final_boss_phase2');
              }
            },
            onHomeCrystalCollected: () => {
              if (!seenDialoguesRef.current.has('final_boss_ending')) {
                seenDialoguesRef.current.add('final_boss_ending');
                setActiveDialogueKey(null);
                setEndingStoryOpen(true);
              }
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

    const recordCheatInput = (code: string) => {
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        handleTouchCheatTap(code);
      } else {
        cheatBufferRef.current = [];
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

      if (!e.repeat) {
        recordCheatInput(e.code);
      }

      if (storyOpenRef.current || endingStoryOpenRef.current || dialogueOpenRef.current) return;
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

    let swipeStartX = 0;
    let swipeStartY = 0;
    let swipeActive = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || levelMenuOpenRef.current) {
        swipeActive = false;
        return;
      }
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('button, input, textarea')) {
        swipeActive = false;
        return;
      }
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
      swipeActive = true;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!swipeActive || e.changedTouches.length === 0) return;
      swipeActive = false;
      const dx = e.changedTouches[0].clientX - swipeStartX;
      const dy = e.changedTouches[0].clientY - swipeStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (Math.max(absX, absY) < 34) return;
      if (absY >= absX) {
        recordCheatInput(dy < 0 ? 'ArrowUp' : 'ArrowDown');
      } else {
        recordCheatInput(dx < 0 ? 'ArrowLeft' : 'ArrowRight');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      if (cheatBannerTimerRef.current !== null) {
        window.clearTimeout(cheatBannerTimerRef.current);
        cheatBannerTimerRef.current = null;
      }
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
    setEndingStoryOpen(false);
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
    setLeaderboard(fresh.leaderboard ?? []);
    setLastLeaderboardEntryId(null);
    setIsNewRecord(false);
    setLevelMenuOpen(false);
    const engine = engineRef.current;
    if (!engine) return;
    const nextTarget: GameState = engine.getState() === 'TITLE_MENU' ? 'TITLE_MENU' : 'PLAYING';
    engine.resetProgress(nextTarget);
  }, [resetDialogueSeen]);

  const handleGoMainMenu = useCallback(() => {
    gameAudio.unlock();
    resetDialogueSeen();
    setLevelMenuOpen(false);
    engineRef.current?.setState('TITLE_MENU');
  }, [resetDialogueSeen]);

  const handleSaveLeaderboardName = useCallback(
    (name: string) => {
      if (!lastLeaderboardEntryId) return;
      const updated = updateLeaderboardEntryName(
        lastLeaderboardEntryId,
        name,
        langRef.current,
      );
      setLeaderboard(updated.leaderboard ?? []);
    },
    [lastLeaderboardEntryId],
  );

  const finalizeCampaignEnding = useCallback(() => {
    const snap = hudRef.current;
    const prevCleared = clearedLevelsRef.current.filter((r) => r.level < snap.loopCount);
    const totalTime =
      prevCleared.reduce((acc, r) => acc + r.bestTimeSeconds, 0) +
      Math.max(0, Math.floor(snap.elapsedSeconds));
    const totalRelics =
      prevCleared.reduce((acc, r) => acc + r.bestRelics, 0) + snap.relics;
    const finalScore = snap.score + 250 * snap.loopCount;
    const rank = computeFinalRank(finalScore, totalTime, totalRelics);
    const saved = saveLeaderboardEntry(
      {
        name: 'Arif',
        score: finalScore,
        totalTimeSeconds: totalTime,
        totalRelics,
      },
      langRef.current,
    );
    setLeaderboard(saved.progress.leaderboard ?? []);
    setLastLeaderboardEntryId(saved.entry.id);
    setIsNewRecord(saved.isNewRecord);
    setFinalRank(rank);
    setTotalCampaignTime(totalTime);
    setTotalCampaignRelics(totalRelics);
    engineRef.current?.triggerFinishOverlay();
  }, []);

  const handleFinishEndingStory = useCallback(() => {
    gameAudio.unlock();
    setEndingStoryOpen(false);
    finalizeCampaignEnding();
  }, [finalizeCampaignEnding]);

  const handleFinishDialogue = useCallback(() => {
    const finishedKey = activeDialogueKey;
    setActiveDialogueKey(null);
    if (finishedKey === 'final_boss_ending') {
      finalizeCampaignEnding();
    }
  }, [activeDialogueKey, finalizeCampaignEnding]);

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

  const handleTouchCheatTap = useCallback(
    (code: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight') => {
      const CHEAT_SEQUENCE = [
        'ArrowUp',
        'ArrowUp',
        'ArrowDown',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ] as const;
      const now = Date.now();
      if (now - lastCheatKeyAtRef.current > 4000) {
        cheatBufferRef.current = [];
      }
      lastCheatKeyAtRef.current = now;
      const buf = cheatBufferRef.current;
      buf.push(code);
      if (buf.length > CHEAT_SEQUENCE.length) {
        buf.shift();
      }
      if (
        buf.length === CHEAT_SEQUENCE.length &&
        CHEAT_SEQUENCE.every((seqCode, idx) => buf[idx] === seqCode)
      ) {
        cheatBufferRef.current = [];
        unlockAllLevelsInStorage(langRef.current);
        setBoltBefriended(true);
        engineRef.current?.unlockAllLevels();
        gameAudio.unlock();
        gameAudio.playUpgrade();
        setCheatBannerOpen(true);
        if (cheatBannerTimerRef.current !== null) {
          window.clearTimeout(cheatBannerTimerRef.current);
        }
        cheatBannerTimerRef.current = window.setTimeout(() => {
          setCheatBannerOpen(false);
          cheatBannerTimerRef.current = null;
        }, 3800);
      }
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
          sealsCollected={countCollectedSeals(clearedLevels)}
          finalBossPortraitCanvas={finalBossPortrait}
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
          boltCompanionMode={hud.boltCompanionMode ?? false}
          onTriggerBoltAssist={handleTriggerBoltAssist}
          onAction={handleTouchAction}
          onCheatTap={handleTouchCheatTap}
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
            {hud.boltAssistUnlocked || hud.boltCompanionMode ? (
            <button
              type="button"
              disabled={hud.boltCompanionMode || !hud.boltAssistAvailable}
              aria-label={t.boltAssistAria}
              onClick={handleTriggerBoltAssist}
              className={`pixel-btn pointer-events-auto relative overflow-hidden flex h-10 items-center gap-2 px-3.5 text-xs font-bold whitespace-nowrap shrink-0 transition-opacity ${
                hud.boltCompanionMode
                  ? 'border-2 border-[#fef08a] bg-[#eab308]/95 text-[#1c1917] shadow-[0_3px_0_#713f12] cursor-default'
                  : hud.boltAssistActive
                    ? 'border-2 border-[#fef08a] bg-[#eab308] text-[#1c1917] shadow-[0_3px_0_#713f12]'
                    : hud.boltAssistAvailable
                      ? 'border-2 border-[#fef08a] bg-[#ca8a04]/95 text-[#fef9c3] shadow-[0_3px_0_#713f12] hover:bg-[#eab308] active:translate-y-0.5'
                      : 'border-2 border-[#475569] bg-[#1e293b]/90 text-slate-300 opacity-75 cursor-not-allowed'
              }`}
            >
              {!hud.boltCompanionMode && !hud.boltAssistActive && (hud.boltAssistCooldown ?? 0) > 0 && (hud.boltAssistMaxCooldown ?? 0) > 0 ? (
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
                  hud.boltCompanionMode || hud.boltAssistActive
                    ? 'bg-[#713f12] text-[#fef9c3]'
                    : (hud.boltAssistCooldown ?? 0) > 0
                      ? 'bg-[#0f172a]/70 text-[#fde047]'
                      : 'bg-[#713f12]/80 text-[#fef9c3]'
                }`}
              >
                {hud.boltCompanionMode
                  ? t.boltCompanionActive
                  : hud.boltAssistActive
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
          clearedLevelsCount={
            clearedLevels.length === 0 && hud.highestLevel <= 1
              ? 0
              : Math.max(clearedLevels.length, hud.highestLevel)
          }
          hasSavedProgress={
            clearedLevels.length > 0 ||
            hud.highestLevel > 1 ||
            hud.score > 0 ||
            hud.magicLevels.fire > 1 ||
            hud.magicLevels.ice > 1 ||
            hud.magicLevels.mana > 1
          }
          bgmMuted={bgmMuted}
          leaderboard={leaderboard}
          lastLeaderboardEntryId={lastLeaderboardEntryId}
          isNewRecord={isNewRecord}
          finalRank={finalRank}
          totalCampaignTime={totalCampaignTime}
          totalCampaignRelics={totalCampaignRelics}
          onSaveLeaderboardName={handleSaveLeaderboardName}
          onGoMainMenu={handleGoMainMenu}
          onToggleBgm={handleToggleBgm}
          onChangeLang={handleChangeLang}
          onStart={handleStart}
          onResume={handleResume}
          onNextLevel={handleNextLevel}
          onRetryLevel={handleRetryLevel}
          onResetProgress={handleResetProgress}
          onOpenLevelSelect={() => {
            setLevelSelectTab('levels');
            setLevelMenuOpen(true);
          }}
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
          leaderboard={leaderboard}
          sealsCollected={countCollectedSeals(clearedLevels)}
          initialTab={levelSelectTab}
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

      {/* Illustrated Ending Cutscene Overlay */}
      <StoryIntroOverlay
        open={endingStoryOpen}
        mode="ending"
        lang={lang}
        onComplete={handleFinishEndingStory}
        onSkip={handleFinishEndingStory}
      />

      {/* In-Game JRPG Visual-Novel Dialogue Box */}
      <DialogueBox
        lines={activeDialogueKey ? (t.inGameDialogues[activeDialogueKey] ?? null) : null}
        lang={lang}
        heroPortraitCanvas={heroPortrait}
        finalBossPortraitCanvas={finalBossPortrait}
        onFinish={handleFinishDialogue}
      />

      {/* Cheat Code Activation Toast */}
      {cheatBannerOpen ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-4 left-1/2 z-[70] -translate-x-1/2 px-3"
        >
          <div className="pixel-panel flex items-center gap-3 border-2 border-[#ffd866] bg-[#161e2e]/95 px-4 py-2.5 shadow-lg">
            <Sparkles className="h-5 w-5 shrink-0 text-[#ffd866]" />
            <div className="text-left">
              <div className="font-pixel text-[11px] sm:text-xs uppercase tracking-wider text-[#ffd866]">
                {t.cheatUnlockedAllTitle}
              </div>
              <div className="mt-0.5 text-[11px] sm:text-xs text-[#e0f2fe]">
                {t.cheatUnlockedAllDesc}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
