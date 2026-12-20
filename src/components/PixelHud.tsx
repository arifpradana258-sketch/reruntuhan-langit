import { Gamepad2, LogOut, Music, Pause, RotateCcw, Swords, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import type { BossKind, GameState, HudSnapshot } from '../types/game';
import { LanguageToggle } from './LanguageToggle';

const BOSS_THEME: Record<
  BossKind,
  { badge: string; title: string; bar: string; highlight: string; shadow: string }
> = {
  stone_golem: {
    badge: 'bg-[#c94324]',
    title: 'text-[#ffd866]',
    bar: 'bg-[#dc2626]',
    highlight: 'bg-[#fca5a5]',
    shadow: 'bg-[#7f1d1d]',
  },
  crystal_archmage: {
    badge: 'bg-[#7c3aed]',
    title: 'text-[#e9d5ff]',
    bar: 'bg-[#9333ea]',
    highlight: 'bg-[#e9d5ff]',
    shadow: 'bg-[#4c1d95]',
  },
  ember_wyvern: {
    badge: 'bg-[#c2410c]',
    title: 'text-[#fed7aa]',
    bar: 'bg-[#ea580c]',
    highlight: 'bg-[#fde047]',
    shadow: 'bg-[#7c2d12]',
  },
  storm_colossus: {
    badge: 'bg-[#1d4ed8]',
    title: 'text-[#fef08a]',
    bar: 'bg-[#2563eb]',
    highlight: 'bg-[#fde047]',
    shadow: 'bg-[#1e3a8a]',
  },
  shadow_reaper: {
    badge: 'bg-[#581c87]',
    title: 'text-[#5eead4]',
    bar: 'bg-[#7e22ce]',
    highlight: 'bg-[#5eead4]',
    shadow: 'bg-[#3b0764]',
  },
  bolt: {
    badge: 'bg-[#ca8a04]',
    title: 'text-[#fef08a]',
    bar: 'bg-[#eab308]',
    highlight: 'bg-[#fef9c3]',
    shadow: 'bg-[#854d0e]',
  },
  final_boss: {
    badge: 'bg-[#4c1d95]',
    title: 'text-[#5eead4]',
    bar: 'bg-[#7e22ce]',
    highlight: 'bg-[#f0abfc]',
    shadow: 'bg-[#2e1065]',
  },
};

function BossPortraitThumb({ source }: { source: HTMLCanvasElement | null | undefined }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !source) return;
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0);
  }, [source]);
  if (!source) return null;
  return (
    <canvas
      ref={ref}
      aria-label="Final Boss Portrait"
      className="pixelated h-11 w-auto sm:h-12 shrink-0 border-2 border-[#7e22ce] bg-[#140e24]/90 shadow-[0_3px_0_rgba(12,16,26,0.9)]"
    />
  );
}

interface PixelHudProps {
  hud: HudSnapshot;
  gameState: GameState;
  lang: Language;
  muted: boolean;
  bgmMuted: boolean;
  showTouchControls: boolean;
  sealsCollected?: number;
  finalBossPortraitCanvas?: HTMLCanvasElement | null;
  onChangeLang: (lang: Language) => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onToggleTouch: () => void;
  onTogglePause: () => void;
  onRetryLevel: () => void;
  onResetTraining?: () => void;
  onCycleTrainingBoss?: () => void;
  onExitTraining?: () => void;
}

export function PixelHud({
  hud,
  gameState,
  lang,
  muted,
  bgmMuted,
  showTouchControls,
  sealsCollected = 0,
  finalBossPortraitCanvas,
  onChangeLang,
  onToggleMute,
  onToggleBgm,
  onToggleTouch,
  onTogglePause,
  onRetryLevel,
  onResetTraining,
  onCycleTrainingBoss,
  onExitTraining,
}: PixelHudProps) {
  const t = TRANSLATIONS[lang];
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const mins = String(Math.floor(hud.elapsedSeconds / 60)).padStart(2, '0');
  const secs = String(hud.elapsedSeconds % 60).padStart(2, '0');

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4 short-landscape:px-3 short-landscape:py-2">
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
          {hud.shieldActive ? (
            <span className="font-mono-tabular text-[10px] sm:text-xs font-bold text-[#5eead4] drop-shadow-[0_2px_0_#181c26] whitespace-nowrap">
              · {t.shieldActiveBadge} {hud.shieldRemaining.toFixed(1)}s
            </span>
          ) : null}
        </div>

        {/* Clean unboxed telemetry line */}
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 sm:gap-x-2 pl-0.5 font-mono-tabular text-[10px] sm:text-xs font-bold text-[#f5ebd3] drop-shadow-[0_1.5px_0_rgba(12,16,26,0.95)] whitespace-nowrap">
          {hud.isTrainingArena ? (
            <>
              <span className="text-[#7dd3fc]">{t.trainingBadge}</span>
              <span aria-hidden="true" className="hidden sm:inline text-[#9cc0e3]">
                ·
              </span>
              <span className="hidden sm:inline text-[#fde68a]">{t.trainingHint}</span>
            </>
          ) : (
            <>
              <span className="text-[#ffd866]">
                {t.regionWord} {hud.loopCount}
              </span>
              <span aria-hidden="true" className="text-[#9cc0e3]">
                ·
              </span>
              <span className="text-[#a5f3fc]">
                {t.scoreLabel} {hud.score}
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
            </>
          )}
        </div>

        {/* Magic & Mana Level status text */}
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pl-0.5 font-mono-tabular text-[10px] sm:text-xs font-bold text-[#f5ebd3] drop-shadow-[0_1.5px_0_rgba(12,16,26,0.95)] whitespace-nowrap">
          <span className="text-[#d8b4fe]">{t.magicStatusPrefix}:</span>
          <span className="text-[#fb923c]">
            {t.fireMagicShort} Lv.{hud.magicLevels.fire}
          </span>
          <span aria-hidden="true" className="text-[#9cc0e3]">
            ·
          </span>
          <span className="text-[#7dd3fc]">
            {t.iceMagicShort} Lv.{hud.magicLevels.ice}
          </span>
          <span aria-hidden="true" className="text-[#9cc0e3]">
            ·
          </span>
          <span className="text-[#ffd866]">
            {t.manaMagicShort} Lv.{hud.magicLevels.mana}
          </span>
          {hud.isBonusLevel ? (
            <>
              <span aria-hidden="true" className="text-[#9cc0e3]">
                ·
              </span>
              <span className="text-[#82e25c]">{t.bonusLevelBadge}</span>
            </>
          ) : null}
          {!hud.isTrainingArena ? (
            <>
              <span aria-hidden="true" className="text-[#9cc0e3]">
                ·
              </span>
              <span className={hud.isFinalLevel ? 'text-[#5eead4]' : 'text-[#fde68a]'}>
                {hud.isFinalLevel
                  ? t.finalLevelBadge
                  : t.sealProgressLabel(sealsCollected, 5)}
              </span>
            </>
          ) : null}
        </div>
      </div>

      {/* Top-Right: Language Switcher & Action Controls */}
      <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? t.unmuteTitle : t.muteTitle}
            aria-label={muted ? t.unmuteTitle : t.muteTitle}
            className="pixel-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center bg-[#2d3548]/75 text-[#f5ebd3] hover:bg-[#3a445c]/90"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleBgm}
            title={bgmMuted ? t.bgmOffTitle : t.bgmOnTitle}
            aria-label={bgmMuted ? t.bgmOffTitle : t.bgmOnTitle}
            className={`pixel-btn relative hidden sm:flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center ${
              bgmMuted || muted
                ? 'bg-[#2d3548]/75 text-slate-400 hover:bg-[#3a445c]/90'
                : 'bg-[#364463]/75 text-[#ffd866] hover:bg-[#425378]/90'
            }`}
          >
            <Music className="h-4 w-4" />
            {bgmMuted ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute h-[2px] w-5 rotate-45 bg-[#ff7357]"
              />
            ) : null}
          </button>

          <button
            type="button"
            onClick={onToggleTouch}
            title={t.touchControlsTitle}
            aria-label={t.touchControlsTitle}
            className={`pixel-btn flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 sm:px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              showTouchControls
                ? 'bg-[#3b8c50]/75 text-[#fff8e1]'
                : 'bg-[#2d3548]/75 text-[#cbd5e1] hover:bg-[#3a445c]/90'
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
            <span className="hidden sm:inline">{t.touchShort}</span>
          </button>

          {gameState === 'PLAYING' || gameState === 'PAUSED' ? (
            <>
              {hud.isTrainingArena ? (
                <>
                  <button
                    type="button"
                    onClick={onCycleTrainingBoss}
                    title={t.trainingCycleBossBtn}
                    aria-label={t.trainingCycleBossBtn}
                    className="pixel-btn flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 sm:px-2.5 bg-[#6d28d9]/85 text-[#f3e8ff] hover:bg-[#7c3aed] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <Swords className="h-4 w-4" />
                    <span className="hidden sm:inline">{t.trainingCycleBossBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetTraining}
                    title={t.trainingResetBtn}
                    aria-label={t.trainingResetBtn}
                    className="pixel-btn flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 sm:px-2.5 bg-[#0369a1]/85 text-[#e0f2fe] hover:bg-[#0284c7] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span className="hidden sm:inline">{t.trainingResetBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExitTraining}
                    title={t.trainingExitBtn}
                    aria-label={t.trainingExitBtn}
                    className="pixel-btn flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 sm:px-2.5 bg-[#991b1b]/85 text-[#fee2e2] hover:bg-[#b91c1c] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">{t.trainingExitBtn}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onRetryLevel}
                  title={t.retryLevelBtn}
                  aria-label={t.retryLevelBtn}
                  className="pixel-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center bg-[#2d3548]/75 text-[#ffd866] hover:bg-[#3a445c]/90"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onTogglePause}
                title={t.pauseTitle}
                aria-label={t.pauseTitle}
                className="pixel-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center bg-[#2d3548]/75 text-[#f5ebd3] hover:bg-[#3a445c]/90"
              >
                <Pause className="h-4 w-4" />
              </button>
            </>
          ) : null}
        </div>

        <LanguageToggle lang={lang} onChange={onChangeLang} compact />
      </div>

      {/* Centered Boss HP Bar */}
      {(gameState === 'PLAYING' || gameState === 'PAUSED') && hud.boss ? (() => {
        const theme = BOSS_THEME[hud.boss.kind];
        const isFinalBoss = hud.boss.kind === 'final_boss';
        const bossName =
          isFinalBoss
            ? t.bossFinalName
            : hud.boss.kind === 'bolt'
              ? t.bossBoltName
              : hud.boss.kind === 'crystal_archmage'
                ? t.bossArchmageName
                : hud.boss.kind === 'ember_wyvern'
                  ? t.bossWyvernName
                  : hud.boss.kind === 'storm_colossus'
                    ? t.bossColossusName
                    : hud.boss.kind === 'shadow_reaper'
                      ? t.bossReaperName
                      : hud.isTrainingArena
                        ? t.trainingDummyName
                        : t.bossGolemName;
        return (
          <div className="pointer-events-none fixed inset-x-0 top-[104px] sm:top-[76px] short-landscape:top-[58px] z-10 flex flex-col items-center gap-1.5 px-3">
            <div className="flex w-full max-w-xs sm:max-w-md items-center justify-center gap-2">
              {isFinalBoss ? (
                <BossPortraitThumb source={finalBossPortraitCanvas} />
              ) : null}
              <div className="min-w-0 flex-1 max-w-sm bg-[#1b1f2c]/82 px-2.5 py-1.5 shadow-[0_4px_0_rgba(12,16,26,0.9)] border-2 border-[#4f5469]">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`shrink-0 px-1.5 py-0.5 font-pixel text-[8px] text-[#fff8e1] ${
                        hud.isTrainingArena && hud.boss.kind === 'stone_golem'
                          ? 'bg-[#0284c7]'
                          : theme.badge
                      }`}
                    >
                      {hud.isTrainingArena
                        ? t.trainingDummyPrefix
                        : hud.boss.kind === 'bolt'
                          ? t.rivalPrefix
                          : t.bossPrefix}
                    </span>
                    <span
                      className={`truncate font-pixel text-[9px] sm:text-[10px] tracking-wider ${
                        hud.isTrainingArena && hud.boss.kind === 'stone_golem'
                          ? 'text-[#bae6fd]'
                          : theme.title
                      }`}
                    >
                      {bossName}
                    </span>
                    {isFinalBoss && hud.boss.phase && !hud.boss.defeated ? (
                      <span className="shrink-0 font-mono-tabular text-[9px] font-bold text-[#fde047]">
                        · {t.bossPhaseLabel(hud.boss.phase)}
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[10px] sm:text-xs font-bold text-[#f5ebd3]">
                    {hud.boss.defeated
                      ? t.bossDefeatedLabel
                      : `${hud.boss.hp}/${hud.boss.maxHp}`}
                  </span>
                </div>
                <div className="relative h-3 sm:h-3.5 w-full bg-[#2b3042] p-[2px]">
                  <div
                    className={`relative h-full transition-[width] duration-150 ${theme.bar}`}
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100))}%`,
                    }}
                  >
                    <div className={`h-[2px] w-full ${theme.highlight}`} />
                    <div className={`absolute inset-x-0 bottom-0 h-[2px] ${theme.shadow}`} />
                  </div>
                  {/* Pixel bar notches */}
                  <div className="pointer-events-none absolute inset-0 flex justify-evenly">
                    <span className="h-full w-[2px] bg-[#1b1f2c]/55" />
                    <span className="h-full w-[2px] bg-[#1b1f2c]/55" />
                    <span className="h-full w-[2px] bg-[#1b1f2c]/55" />
                  </div>
                </div>
              </div>
            </div>
            {hud.homeCrystalDropped && !hud.homeCrystalCollected ? (
              <span className="font-pixel text-[10px] sm:text-xs text-[#fde047] drop-shadow-[0_2px_0_#0f172a] animate-pulse">
                {t.homeCrystalHint}
              </span>
            ) : null}
          </div>
        );
      })() : null}
    </div>
  );
}
