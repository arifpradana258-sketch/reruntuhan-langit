/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Flame } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DebugPanel } from './components/DebugPanel';
import { GameOverlays } from './components/GameOverlays';
import { PixelHud } from './components/PixelHud';
import { TouchControls } from './components/TouchControls';
import { gameAudio } from './engine/audio';
import { GameEngine } from './engine/GameEngine';
import { loadSpriteAssets } from './engine/spriteLoader';
import {
  getSavedLanguage,
  saveLanguage,
  TRANSLATIONS,
  type Language,
} from './i18n/translations';
import type {
  AnimationName,
  DebugOptions,
  DebugSnapshot,
  GameState,
  HudSnapshot,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  loopCount: 1,
  energy: 100,
  maxEnergy: 100,
  relics: 0,
  totalRelics: 16,
  progressPct: 0,
  elapsedSeconds: 0,
  checkpointIndex: 0,
  defeatedHazards: 0,
};

const INITIAL_DEBUG_SNAPSHOT: DebugSnapshot = {
  loopCount: 1,
  anim: 'idle',
  frameIndex: 0,
  totalFrames: 4,
  fps: 4,
  loop: true,
  facing: 'right',
  x: 280,
  y: 448,
  vx: 0,
  vy: 0,
  grounded: true,
  crouching: false,
  pivot: [72, 188],
  frameWidth: 144,
  frameHeight: 192,
  cleanedBackground: false,
  activeFireballs: 0,
  attackScale: 0.41,
};

const INITIAL_DEBUG_OPTIONS: DebugOptions = {
  showPivot: false,
  showHitbox: false,
  manualMode: false,
  forcedAnim: 'idle',
  pausedAnim: false,
  manualFrameIndex: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [debugSnap, setDebugSnap] = useState<DebugSnapshot>(INITIAL_DEBUG_SNAPSHOT);
  const [debugOpts, setDebugOpts] = useState<DebugOptions>(INITIAL_DEBUG_OPTIONS);
  const [debugOpen, setDebugOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [lang, setLang] = useState<Language>(() => getSavedLanguage());
  const [creatorLogo, setCreatorLogo] = useState<HTMLCanvasElement | null>(null);
  const [showTouchControls, setShowTouchControls] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      window.innerWidth < 768
    );
  });

  const t = TRANSLATIONS[lang];

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    saveLanguage(nextLang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = TRANSLATIONS[lang].pageTitle;
  }, [lang]);

  useEffect(() => {
    let active = true;
    let engine: GameEngine | null = null;

    loadSpriteAssets()
      .then((sprites) => {
        if (!active || !canvasRef.current) return;
        setCreatorLogo(sprites.creatorLogoCanvas);
        engine = new GameEngine(canvasRef.current, sprites, {
          onHudUpdate: (nextHud) => setHud(nextHud),
          onDebugUpdate: (nextDebug) => setDebugSnap(nextDebug),
          onStateChange: (nextState) => setGameState(nextState),
        });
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
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'F3' || e.code === 'Tab') {
        e.preventDefault();
        setDebugOpen((prev) => !prev);
        return;
      }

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
    setMuted((prev) => {
      const next = !prev;
      gameAudio.setMuted(next);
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
    engineRef.current?.restartGame();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.setState('PLAYING');
  }, []);

  const handleTouchAction = useCallback(
    (action: 'left' | 'right' | 'down' | 'jump' | 'attack', pressed: boolean) => {
      engineRef.current?.setInputKey(action, pressed);
    },
    [],
  );

  const handleUpdateDebug = useCallback((partial: Partial<DebugOptions>) => {
    setDebugOpts((prev) => {
      const next = { ...prev, ...partial };
      engineRef.current?.updateDebugOptions(next);
      return next;
    });
  }, []);

  const handleTriggerAnim = useCallback((anim: AnimationName) => {
    setDebugOpts((prev) => ({
      ...prev,
      manualMode: true,
      forcedAnim: anim,
      pausedAnim: false,
    }));
    engineRef.current?.triggerTestAnimation(anim);
  }, []);

  const handleSpawnFireball = useCallback(() => {
    engineRef.current?.spawnTestFireball();
  }, []);

  const handleNextLevel = useCallback(() => {
    engineRef.current?.nextLevel();
  }, []);

  const handleTriggerFinish = useCallback(() => {
    engineRef.current?.triggerFinishOverlay();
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
          debugOpen={debugOpen}
          showTouchControls={showTouchControls}
          onChangeLang={handleChangeLang}
          onToggleMute={handleToggleMute}
          onToggleDebug={() => setDebugOpen((v) => !v)}
          onToggleTouch={() => setShowTouchControls((v) => !v)}
          onTogglePause={handleTogglePause}
        />
      )}

      {/* Collapsible Sprite & Pivot Inspector Panel */}
      {ready && debugOpen && (
        <DebugPanel
          snapshot={debugSnap}
          options={debugOpts}
          lang={lang}
          onUpdateOptions={handleUpdateDebug}
          onTriggerAnim={handleTriggerAnim}
          onSpawnFireball={handleSpawnFireball}
          onTriggerFinish={handleTriggerFinish}
          onNextLevel={handleNextLevel}
          onClose={() => setDebugOpen(false)}
        />
      )}

      {/* On-Screen Touch Controls (or compact Attack button on desktop) */}
      {ready && gameState === 'PLAYING' && showTouchControls ? (
        <TouchControls key={hud.loopCount} lang={lang} onAction={handleTouchAction} />
      ) : null}

      {ready && gameState === 'PLAYING' && !showTouchControls ? (
        <div className="pointer-events-none fixed right-4 bottom-4 z-20">
          <button
            type="button"
            aria-label={t.attackLabel}
            onClick={() => handleTouchAction('attack', true)}
            className="pixel-btn pointer-events-auto flex items-center gap-1.5 bg-[#c94324]/90 px-4 py-2.5 text-xs font-bold text-[#fff8e1] hover:bg-[#ea580c]"
          >
            <Flame className="h-4 w-4" />
            <span className="font-pixel text-[10px]">Attack (J/Z)</span>
          </button>
        </div>
      ) : null}

      {/* Game Shell Overlays (Title, Pause, Level Complete, Game Over) */}
      {ready && (
        <GameOverlays
          gameState={gameState}
          hud={hud}
          lang={lang}
          creatorLogo={creatorLogo}
          onChangeLang={handleChangeLang}
          onStart={handleStart}
          onResume={handleResume}
          onNextLevel={handleNextLevel}
          onRestart={handleStart}
        />
      )}
    </main>
  );
}
