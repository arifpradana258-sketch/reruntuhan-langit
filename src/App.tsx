/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Flame } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOverlays } from './components/GameOverlays';
import { LevelSelectModal } from './components/LevelSelectModal';
import { PixelHud } from './components/PixelHud';
import { TouchControls } from './components/TouchControls';
import { gameAudio } from './engine/audio';
import { GameEngine } from './engine/GameEngine';
import {
  getSavedProgress,
  resetSavedProgress,
  saveActiveLevelState,
  saveClearedLevel,
  updateLanguageInStorage,
} from './engine/progressStorage';
import { loadSpriteAssets } from './engine/spriteLoader';
import {
  TRANSLATIONS,
  type Language,
} from './i18n/translations';
import type { ClearedLevelRecord, GameState, HudSnapshot } from './types/game';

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
  finalAttackAvailable: false,
  finalAttackActive: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [initialLoaded] = useState(() => getSavedProgress());
  const initialLoadedRef = useRef(initialLoaded);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [gameState, setGameState] = useState<GameState>(() =>
    initialLoaded.hasSavedRun ? 'PLAYING' : 'TITLE_MENU',
  );
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    loopCount: initialLoaded.progress.currentLevel,
    highestLevel: initialLoaded.progress.highestLevel,
    score: initialLoaded.progress.score,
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
  const [clearedLevels, setClearedLevels] = useState<ClearedLevelRecord[]>(
    () => initialLoaded.progress.clearedLevels,
  );
  const [levelMenuOpen, setLevelMenuOpen] = useState(false);
  const levelMenuOpenRef = useRef(levelMenuOpen);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    levelMenuOpenRef.current = levelMenuOpen;
    if (levelMenuOpen) {
      engineRef.current?.clearInputs();
    }
  }, [levelMenuOpen]);

  const touchOverrideRef = useRef(false);
  const detectMobileTouchDevice = () => {
    if (typeof window === 'undefined') return false;
    const isNarrowMobile = window.innerWidth < 768;
    const hasCoarseNoHover =
      window.matchMedia('(pointer: coarse)').matches &&
      window.matchMedia('(hover: none)').matches;
    return isNarrowMobile || hasCoarseNoHover;
  };

  const [showTouchControls, setShowTouchControls] = useState(detectMobileTouchDevice);

  useEffect(() => {
    const syncResponsiveTouchMode = () => {
      if (!touchOverrideRef.current) {
        setShowTouchControls(detectMobileTouchDevice());
      }
    };
    window.addEventListener('resize', syncResponsiveTouchMode);
    return () => window.removeEventListener('resize', syncResponsiveTouchMode);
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
          },
          bootProgress.hasSavedRun
            ? {
                initialLevel: bootProgress.progress.currentLevel,
                initialHighestLevel: bootProgress.progress.highestLevel,
                initialScore: bootProgress.progress.score,
                initialState: 'PLAYING',
              }
            : undefined,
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
      if ((e.code === 'KeyF' || e.code === 'KeyE') && st === 'PLAYING') {
        if (engine.canTriggerFinalAttack()) {
          e.preventDefault();
          engine.triggerFinalAttack();
        }
        return;
      }

      if ((e.code === 'Enter' || e.code === 'Space') && st !== 'PLAYING' && st !== 'PAUSED') {
        e.preventDefault();
        if (st === 'LEVEL_COMPLETE') {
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

  const handleStart = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.restartCurrentLevel();
  }, []);

  const handleRetryLevel = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.restartCurrentLevel();
  }, []);

  const handleResetProgress = useCallback(() => {
    gameAudio.unlock();
    const fresh = resetSavedProgress(langRef.current);
    setClearedLevels(fresh.clearedLevels);
    setLevelMenuOpen(false);
    const engine = engineRef.current;
    if (!engine) return;
    const nextTarget: GameState = engine.getState() === 'TITLE_MENU' ? 'TITLE_MENU' : 'PLAYING';
    engine.resetProgress(nextTarget);
  }, []);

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

  const handleTriggerFinalAttack = useCallback(() => {
    gameAudio.unlock();
    engineRef.current?.triggerFinalAttack();
  }, []);

  const handleNextLevel = useCallback(() => {
    gameAudio.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    saveActiveLevelState(hud.loopCount + 1, hud.score, langRef.current);
    engine.nextLevel();
  }, [hud.loopCount, hud.score]);

  const handleSelectLevel = useCallback(
    (level: number) => {
      gameAudio.unlock();
      setLevelMenuOpen(false);
      saveActiveLevelState(level, hud.score, langRef.current);
      engineRef.current?.startAtLevel(level);
    },
    [hud.score],
  );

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
        />
      )}

      {/* On-Screen Touch Controls (or compact Attack button on desktop) */}
      {ready && gameState === 'PLAYING' && showTouchControls ? (
        <TouchControls key={hud.loopCount} lang={lang} onAction={handleTouchAction} />
      ) : null}

      {ready && gameState === 'PLAYING' && hud.finalAttackAvailable ? (
        <div
          className={`pointer-events-none fixed inset-x-0 z-25 flex justify-center px-3 ${
            showTouchControls ? 'bottom-28 sm:bottom-6' : 'bottom-5'
          }`}
        >
          <button
            type="button"
            aria-label={t.finalAttackAria}
            onClick={handleTriggerFinalAttack}
            className="pixel-btn pointer-events-auto flex items-center gap-2 border-2 border-[#fff3b0] bg-[#dc2626] px-4 py-2.5 text-[#fff8e1] shadow-[0_4px_0_#7f1d1d] hover:bg-[#ef4444] active:translate-y-0.5"
          >
            <Flame className="h-4 w-4 text-[#ffd866]" />
            <span className="font-pixel text-[11px] tracking-wide uppercase">
              {t.finalAttackBtn}
            </span>
            <span className="hidden bg-[#7f1d1d]/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fef08a] sm:inline">
              F / E
            </span>
          </button>
        </div>
      ) : null}

      {ready && gameState === 'PLAYING' && !showTouchControls ? (
        <>
          <div className="pointer-events-none fixed left-4 bottom-4 z-20 hidden md:block">
            <span className="font-mono-tabular text-xs font-medium text-[#fff8e1]/90 drop-shadow-[0_1.5px_0_rgba(12,16,26,0.95)]">
              {t.controlsHint}
            </span>
          </div>
          <div className="pointer-events-none fixed right-4 bottom-4 z-20">
            <button
              type="button"
              aria-label={t.attackLabel}
              onClick={() => handleTouchAction('attack', true)}
              className="pixel-btn pointer-events-auto flex items-center gap-1.5 bg-[#c94324]/90 px-4 py-2.5 text-xs font-bold text-[#fff8e1] hover:bg-[#ea580c]"
            >
              <Flame className="h-4 w-4" />
              <span className="font-pixel text-[10px]">{t.attackLabel} (J/Z)</span>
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
          hasSavedProgress={clearedLevels.length > 0 || hud.highestLevel > 1 || hud.score > 0}
          bgmMuted={bgmMuted}
          onToggleBgm={handleToggleBgm}
          onChangeLang={handleChangeLang}
          onStart={handleStart}
          onResume={handleResume}
          onNextLevel={handleNextLevel}
          onRetryLevel={handleRetryLevel}
          onResetProgress={handleResetProgress}
          onOpenLevelSelect={() => setLevelMenuOpen(true)}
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
    </main>
  );
}
