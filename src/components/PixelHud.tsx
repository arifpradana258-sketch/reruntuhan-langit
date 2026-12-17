import { Eye, Gamepad2, Pause, Volume2, VolumeX } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import type { GameState, HudSnapshot } from '../types/game';
import { LanguageToggle } from './LanguageToggle';

interface PixelHudProps {
  hud: HudSnapshot;
  gameState: GameState;
  lang: Language;
  muted: boolean;
  debugOpen: boolean;
  showTouchControls: boolean;
  onChangeLang: (lang: Language) => void;
  onToggleMute: () => void;
  onToggleDebug: () => void;
  onToggleTouch: () => void;
  onTogglePause: () => void;
}

export function PixelHud({
  hud,
  gameState,
  lang,
  muted,
  debugOpen,
  showTouchControls,
  onChangeLang,
  onToggleMute,
  onToggleDebug,
  onToggleTouch,
  onTogglePause,
}: PixelHudProps) {
  const t = TRANSLATIONS[lang];
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const mins = String(Math.floor(hud.elapsedSeconds / 60)).padStart(2, '0');
  const secs = String(hud.elapsedSeconds % 60).padStart(2, '0');

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4">
      {/* Top-Left: Pixel Art Status / Energy Bar */}
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center gap-1.5">
          {/* Ancient stone emblem socket */}
          <svg
            width="34"
            height="24"
            viewBox="0 0 21 15"
            className="pixelated shrink-0 sm:h-[30px] sm:w-[42px] drop-shadow-[0_2px_0_rgba(12,16,26,0.9)]"
            aria-hidden="true"
          >
            {/* Outer dark ring */}
            <rect x="1" y="3" width="9" height="9" fill="#232635" />
            <rect x="2" y="2" width="7" height="11" fill="#4f5469" />
            <rect x="3" y="4" width="5" height="7" fill="#7c829c" />
            <rect x="4" y="6" width="3" height="3" fill="#232635" />
            {/* Scroll / Core socket */}
            <rect x="11" y="1" width="9" height="13" fill="#232635" />
            <rect x="12" y="2" width="7" height="11" fill="#e5d7b8" />
            <rect x="13" y="3" width="5" height="9" fill="#9c8a6c" />
            <rect x="14" y="4" width="3" height="7" fill="#5cc8ff" />
          </svg>

          {/* Segmented pixel energy bar */}
          <div className="relative h-5 w-24 sm:h-6 sm:w-52 bg-[#232635] p-[2px] sm:p-[3px] shadow-[0_3px_0_rgba(12,16,26,0.85)]">
            <div className="h-full w-full bg-[#363a4d] p-[2px]">
              <div
                className="relative h-full bg-[#eb9226] transition-[width] duration-150"
                style={{ width: `${energyPct}%` }}
              >
                <div className="h-[3px] w-full bg-[#ffd866]" />
                <div className="absolute inset-x-0 bottom-0 h-[3px] bg-[#b55e14]" />
              </div>
            </div>
            {/* Segment dividers */}
            <div className="pointer-events-none absolute inset-1 flex justify-evenly">
              <span className="h-full w-[2px] bg-[#232635]/60" />
              <span className="h-full w-[2px] bg-[#232635]/60" />
              <span className="h-full w-[2px] bg-[#232635]/60" />
            </div>
          </div>

          <span className="font-mono-tabular text-[11px] sm:text-xs font-bold text-[#fff8e1] drop-shadow-[0_2px_0_#181c26] whitespace-nowrap">
            {hud.energy}/{hud.maxEnergy}
          </span>
        </div>

        {/* Clean unboxed telemetry line */}
        <div className="flex items-center gap-1.5 sm:gap-2 pl-0.5 font-mono-tabular text-[10px] sm:text-xs font-bold text-[#f5ebd3] drop-shadow-[0_1.5px_0_rgba(12,16,26,0.95)] whitespace-nowrap">
          <span className="text-[#ffd866]">
            {t.regionWord} {hud.loopCount}
          </span>
          <span aria-hidden="true" className="text-[#9cc0e3]">
            ·
          </span>
          <span>
            {t.relicsLabel} {hud.relics}/{hud.totalRelics}
          </span>
          <span aria-hidden="true" className="text-[#9cc0e3]">
            ·
          </span>
          <span>
            {t.distanceLabel} {hud.progressPct}%
          </span>
          <span aria-hidden="true" className="text-[#9cc0e3]">
            ·
          </span>
          <span>
            {mins}:{secs}
          </span>
        </div>
      </div>

      {/* Top-Right: Language Switcher & Action Controls */}
      <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? t.unmuteTitle : t.muteTitle}
            aria-label={muted ? t.unmuteTitle : t.muteTitle}
            className="pixel-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center bg-[#2d3548] text-[#f5ebd3] hover:bg-[#3a445c]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleTouch}
            title={t.touchControlsTitle}
            aria-label={t.touchControlsTitle}
            className={`pixel-btn flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 sm:px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              showTouchControls
                ? 'bg-[#3b8c50] text-[#fff8e1]'
                : 'bg-[#2d3548] text-[#cbd5e1] hover:bg-[#3a445c]'
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
            <span className="hidden sm:inline">{t.touchShort}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDebug}
            title={t.debugTitle}
            aria-label={t.debugTitle}
            className={`pixel-btn flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 sm:px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              debugOpen
                ? 'bg-[#d98324] text-[#fff8e1]'
                : 'bg-[#2d3548] text-[#cbd5e1] hover:bg-[#3a445c]'
            }`}
          >
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">{t.debugShort}</span>
          </button>

          {gameState === 'PLAYING' || gameState === 'PAUSED' ? (
            <button
              type="button"
              onClick={onTogglePause}
              title={t.pauseTitle}
              aria-label={t.pauseTitle}
              className="pixel-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center bg-[#2d3548] text-[#f5ebd3] hover:bg-[#3a445c]"
            >
              <Pause className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <LanguageToggle lang={lang} onChange={onChangeLang} compact />
      </div>
    </div>
  );
}
