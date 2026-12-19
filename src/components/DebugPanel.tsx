import { ChevronLeft, ChevronRight, FastForward, Flag, Flame, Pause, Play, RotateCcw, X } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import type { AnimationName, DebugOptions, DebugSnapshot } from '../types/game';

interface DebugPanelProps {
  snapshot: DebugSnapshot;
  options: DebugOptions;
  lang: Language;
  onUpdateOptions: (partial: Partial<DebugOptions>) => void;
  onTriggerAnim: (anim: AnimationName) => void;
  onSpawnFireball: () => void;
  onTriggerFinish: () => void;
  onNextLevel: () => void;
  onClose: () => void;
}

const ANIM_LIST: { key: AnimationName; label: string }[] = [
  { key: 'idle', label: 'idle' },
  { key: 'jalan', label: 'jalan' },
  { key: 'lompat', label: 'lompat' },
  { key: 'jongkok', label: 'jongkok' },
  { key: 'jongkokJalan', label: 'jongkokJalan' },
  { key: 'serangan', label: 'serangan' },
  { key: 'seranganEs', label: 'seranganEs' },
  { key: 'finalAttack', label: 'finalAttack' },
  { key: 'hujanEs', label: 'hujanEs' },
];

export function DebugPanel({
  snapshot,
  options,
  lang,
  onUpdateOptions,
  onTriggerAnim,
  onSpawnFireball,
  onTriggerFinish,
  onNextLevel,
  onClose,
}: DebugPanelProps) {
  const t = TRANSLATIONS[lang];

  return (
    <aside
      aria-label={t.debugPanelTitle}
      className="pointer-events-auto fixed top-16 right-3 z-30 w-72 sm:right-4 pixel-panel p-3 text-xs text-[#e2e8f0]"
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-[#465066] pb-2">
        <span className="font-pixel text-[11px] text-[#ffd866]">{t.debugPanelTitle}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeDebugAria}
          className="flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:bg-slate-700 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Mode Switch */}
      <div className="mb-2.5 flex gap-1 bg-[#121622] p-1">
        <button
          type="button"
          onClick={() => onUpdateOptions({ manualMode: false, pausedAnim: false })}
          className={`flex-1 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            !options.manualMode ? 'bg-[#3b8c50] text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          {t.modeAuto}
        </button>
        <button
          type="button"
          onClick={() => onUpdateOptions({ manualMode: true })}
          className={`flex-1 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            options.manualMode ? 'bg-[#d98324] text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          {t.modeManual}
        </button>
      </div>

      {/* Animation Selector Buttons */}
      <div className="mb-2 grid grid-cols-2 gap-1.5">
        {ANIM_LIST.map((item) => {
          const active = snapshot.anim === item.key;
          const isAttack = item.key === 'serangan';
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onTriggerAnim(item.key)}
              className={`pixel-btn px-2 py-1.5 font-mono-tabular text-[11px] font-bold whitespace-nowrap ${
                active
                  ? isAttack
                    ? 'bg-[#d95324] text-white'
                    : 'bg-[#4f8fba] text-white'
                  : 'bg-[#2a3144] text-slate-300 hover:bg-[#374059]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Fireball Direct Test Trigger */}
      <button
        type="button"
        onClick={onSpawnFireball}
        className="pixel-btn mb-2 flex w-full items-center justify-center gap-1.5 bg-[#b83b24] py-1.5 font-mono-tabular text-[11px] font-bold text-[#fff8e1] hover:bg-[#d94a2b]"
      >
        <Flame className="h-3.5 w-3.5" />
        <span>{t.fireFireball}</span>
      </button>

      {/* Level Finish & Region Quick Test */}
      <div className="mb-2.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onTriggerFinish}
          className="pixel-btn flex items-center justify-center gap-1 bg-[#355c7d] py-1.5 font-mono-tabular text-[11px] font-bold text-[#fff8e1] hover:bg-[#437299]"
        >
          <Flag className="h-3 w-3" />
          <span>{t.finishPanelBtn}</span>
        </button>
        <button
          type="button"
          onClick={onNextLevel}
          className="pixel-btn flex items-center justify-center gap-1 bg-[#3b8c50] py-1.5 font-mono-tabular text-[11px] font-bold text-[#fff8e1] hover:bg-[#49a360]"
        >
          <FastForward className="h-3 w-3" />
          <span>{t.nextRegionBtn}</span>
        </button>
      </div>

      {/* Manual Playback Controls */}
      {options.manualMode ? (
        <div className="mb-2.5 flex items-center justify-between gap-1 bg-[#121622] px-2 py-1.5">
          <button
            type="button"
            onClick={() =>
              onUpdateOptions({
                pausedAnim: true,
                manualFrameIndex:
                  (snapshot.frameIndex - 1 + snapshot.totalFrames) % snapshot.totalFrames,
              })
            }
            aria-label={t.prevFrameAria}
            className="flex h-7 w-7 items-center justify-center bg-[#2a3144] text-slate-200 hover:bg-[#374059]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateOptions({
                pausedAnim: !options.pausedAnim,
                manualFrameIndex: snapshot.frameIndex,
              })
            }
            className="flex flex-1 items-center justify-center gap-1 bg-[#2a3144] py-1 text-[11px] font-semibold text-white hover:bg-[#374059]"
          >
            {options.pausedAnim ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span>{options.pausedAnim ? t.playFrame : t.pauseFrame}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateOptions({
                pausedAnim: true,
                manualFrameIndex: (snapshot.frameIndex + 1) % snapshot.totalFrames,
              })
            }
            aria-label={t.nextFrameAria}
            className="flex h-7 w-7 items-center justify-center bg-[#2a3144] text-slate-200 hover:bg-[#374059]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onTriggerAnim(options.forcedAnim)}
            title={t.replayAnim}
            aria-label={t.replayAnim}
            className="flex h-7 w-7 items-center justify-center bg-[#2a3144] text-slate-200 hover:bg-[#374059]"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      ) : null}

      {/* Visual Overlay Toggles */}
      <div className="mb-2.5 flex flex-col gap-1.5">
        <label className="flex cursor-pointer items-center justify-between bg-[#1b2233] px-2.5 py-1.5">
          <span>{t.showPivotLabel} [{snapshot.pivot[0]}, {snapshot.pivot[1]}]</span>
          <input
            type="checkbox"
            checked={options.showPivot}
            onChange={(e) => onUpdateOptions({ showPivot: e.target.checked })}
            className="h-4 w-4 accent-[#ffd866]"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between bg-[#1b2233] px-2.5 py-1.5">
          <span>{t.showHitboxLabel}</span>
          <input
            type="checkbox"
            checked={options.showHitbox}
            onChange={(e) => onUpdateOptions({ showHitbox: e.target.checked })}
            className="h-4 w-4 accent-[#4ade80]"
          />
        </label>
      </div>

      {/* Live Sprite Telemetry */}
      <div className="grid grid-cols-2 gap-x-2 gap-y-1 border-t border-[#465066] pt-2 font-mono-tabular text-[11px] text-slate-300">
        <span>{t.regionWord}: {snapshot.loopCount}</span>
        <span>Frame: {snapshot.frameIndex + 1}/{snapshot.totalFrames}</span>
        <span>{t.facingLabel}: {snapshot.facing === 'right' ? t.facingRight : t.facingLeft}</span>
        <span>{t.sizeLabel}: {snapshot.frameWidth}×{snapshot.frameHeight}</span>
        <span>{t.attackScaleLabel}: {snapshot.attackScale}</span>
        <span>{t.fireballsLabel}: {snapshot.activeFireballs}</span>
      </div>
    </aside>
  );
}
