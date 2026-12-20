import { BookOpen, Flame, Snowflake, Sparkles, Swords, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import type { GameState, HudSnapshot, LeaderboardEntry, MagicUpgradeKind } from '../types/game';
import { LanguageToggle } from './LanguageToggle';

interface GameOverlaysProps {
  gameState: GameState;
  hud: HudSnapshot;
  lang: Language;
  creatorLogo: HTMLCanvasElement | null;
  clearedLevelsCount: number;
  hasSavedProgress: boolean;
  bgmMuted: boolean;
  leaderboard?: LeaderboardEntry[];
  lastLeaderboardEntryId?: string | null;
  isNewRecord?: boolean;
  finalRank?: 'S' | 'A' | 'B' | 'C';
  totalCampaignTime?: number;
  totalCampaignRelics?: number;
  onSaveLeaderboardName?: (name: string) => void;
  onGoMainMenu?: () => void;
  onToggleBgm: () => void;
  onChangeLang: (lang: Language) => void;
  onStart: () => void;
  onResume: () => void;
  onNextLevel: () => void;
  onRetryLevel: () => void;
  onResetProgress: () => void;
  onOpenLevelSelect: () => void;
  onUpgradeMagic: (kind: MagicUpgradeKind) => void;
  onStartTraining: () => void;
  onExitTraining: () => void;
  onOpenStory: () => void;
}

function PixelCreatorLogoCanvas({ logo }: { logo: HTMLCanvasElement | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !logo) return;
    canvas.width = logo.width;
    canvas.height = logo.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(logo, 0, 0);
  }, [logo]);

  if (!logo) {
    // Minimal pixel fallback matching coral/yellow/pink A motif
    return (
      <svg
        width="44"
        height="42"
        viewBox="0 0 11 10"
        className="pixelated h-10 w-11 sm:h-12 sm:w-[52px] shrink-0"
        aria-hidden="true"
      >
        <rect x="4" y="1" width="2" height="1" fill="#f4b8d9" />
        <rect x="5" y="1" width="2" height="2" fill="#fcec5e" />
        <rect x="2" y="3" width="2" height="3" fill="#f4b8d9" />
        <rect x="3" y="3" width="5" height="4" fill="#fcec5e" />
        <rect x="5" y="3" width="3" height="4" fill="#eb5c47" />
        <rect x="2" y="6" width="8" height="2" fill="#fcec5e" />
        <rect x="6" y="6" width="3" height="3" fill="#eb5c47" />
      </svg>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={logo.width}
      height={logo.height}
      aria-label="Logo Pixel Art Arif Pradana"
      className="pixelated h-11 w-11 sm:h-14 sm:w-14 shrink-0 object-contain"
    />
  );
}

export function GameOverlays({
  gameState,
  hud,
  lang,
  creatorLogo,
  clearedLevelsCount,
  hasSavedProgress,
  bgmMuted,
  leaderboard = [],
  lastLeaderboardEntryId = null,
  isNewRecord = false,
  finalRank = 'A',
  totalCampaignTime = 0,
  totalCampaignRelics = 0,
  onSaveLeaderboardName,
  onGoMainMenu,
  onToggleBgm,
  onChangeLang,
  onStart,
  onResume,
  onNextLevel,
  onRetryLevel,
  onResetProgress,
  onOpenLevelSelect,
  onUpgradeMagic,
  onStartTraining,
  onExitTraining,
  onOpenStory,
}: GameOverlaysProps) {
  const [nameInput, setNameInput] = useState('Arif');
  const [nameSaved, setNameSaved] = useState(false);

  useEffect(() => {
    setNameSaved(false);
    setNameInput('Arif');
  }, [lastLeaderboardEntryId]);

  if (gameState === 'PLAYING') return null;

  const t = TRANSLATIONS[lang];
  const mins = String(Math.floor(hud.elapsedSeconds / 60)).padStart(2, '0');
  const secs = String(hud.elapsedSeconds % 60).padStart(2, '0');
  const campMins = String(Math.floor(totalCampaignTime / 60)).padStart(2, '0');
  const campSecs = String(totalCampaignTime % 60).padStart(2, '0');
  const isVictoryEnding = gameState === 'LEVEL_COMPLETE' && hud.isFinalLevel;

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-[#111827]/35 via-[#111827]/25 to-[#111827]/70 px-4 pt-16 pb-4 sm:px-6 sm:pt-20 sm:pb-6 text-center">
        <div className="my-auto flex max-w-xl flex-col items-center gap-3.5 sm:gap-5 py-2">
          {/* Bespoke Pixel Stone Ring Emblem */}
          <svg
            width="76"
            height="76"
            viewBox="0 0 19 19"
            className="pixelated h-14 w-14 sm:h-[76px] sm:w-[76px] drop-shadow-[0_4px_0_rgba(15,20,30,0.85)]"
            aria-hidden="true"
          >
            <rect x="6" y="1" width="7" height="2" fill="#b8bcd4" />
            <rect x="4" y="3" width="3" height="2" fill="#9ea3bb" />
            <rect x="12" y="3" width="3" height="2" fill="#75798f" />
            <rect x="3" y="5" width="2" height="5" fill="#9ea3bb" />
            <rect x="14" y="5" width="2" height="5" fill="#54576b" />
            <rect x="4" y="10" width="3" height="2" fill="#75798f" />
            <rect x="12" y="10" width="3" height="2" fill="#54576b" />
            <rect x="6" y="12" width="7" height="6" fill="#75798f" />
            <rect x="7" y="12" width="2" height="6" fill="#a1a5bd" />
            <rect x="8" y="6" width="3" height="4" fill="#5cd0ff" />
            <rect x="9" y="7" width="1" height="2" fill="#e6f9ff" />
          </svg>

          <div className="flex flex-col items-center gap-2">
            <h1 className="font-pixel text-2xl sm:text-5xl uppercase leading-tight tracking-tight text-[#fff8e1] drop-shadow-[0_4px_0_#1e2536]">
              {t.gameTitle}
            </h1>
            <p className="max-w-md text-xs sm:text-base font-medium text-[#f5ebd3] drop-shadow-[0_2px_0_rgba(12,16,26,0.9)]">
              {t.gameSubtitle}
            </p>
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onStart}
              className="pixel-btn bg-[#eb9226] px-7 sm:px-8 py-3 sm:py-3.5 font-pixel text-sm sm:text-base uppercase text-[#1b1614] hover:bg-[#ffa93a] whitespace-nowrap shrink-0"
            >
              {t.startGame}
            </button>
            <button
              type="button"
              onClick={onStartTraining}
              className="pixel-btn flex items-center gap-1.5 bg-[#0284c7] px-5 sm:px-6 py-3 sm:py-3.5 font-pixel text-xs sm:text-sm uppercase text-[#f0f9ff] hover:bg-[#0ea5e9] whitespace-nowrap shrink-0"
            >
              <Swords className="h-4 w-4 text-[#bae6fd]" />
              {t.trainingBtn}
            </button>
            <button
              type="button"
              onClick={onOpenStory}
              className="pixel-btn flex items-center gap-1.5 bg-[#4c1d95] px-5 sm:px-6 py-3 sm:py-3.5 font-pixel text-xs sm:text-sm uppercase text-[#f3e8ff] hover:bg-[#6d28d9] whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4 text-[#e9d5ff]" />
              {t.storyBtn}
            </button>
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="pixel-btn bg-[#2d3548] px-5 sm:px-6 py-3 sm:py-3.5 font-pixel text-xs sm:text-sm uppercase text-[#ffd866] hover:bg-[#3a445c] whitespace-nowrap shrink-0"
            >
              {t.levelSelectBtn}
              {clearedLevelsCount > 0 ? ` (${clearedLevelsCount})` : ''}
            </button>
            {hasSavedProgress ? (
              <button
                type="button"
                onClick={onResetProgress}
                className="pixel-btn bg-[#7f1d1d] px-4 py-3 sm:py-3.5 font-pixel text-xs uppercase text-[#fee2e2] hover:bg-[#991b1b] whitespace-nowrap shrink-0"
              >
                {t.resetProgressBtn}
              </button>
            ) : null}
          </div>

          <p className="font-mono-tabular text-[11px] sm:text-xs font-medium text-[#e2e8f0] drop-shadow-[0_1.5px_0_rgba(12,16,26,0.95)]">
            {t.controlsHint}
          </p>

          {/* Language Switcher on Title Screen */}
          <div className="flex items-center gap-2 pt-0.5">
            <span className="font-pixel text-[10px] uppercase tracking-wider text-[#f5ebd3] drop-shadow-[0_2px_0_#121620]">
              {t.langLabel}:
            </span>
            <LanguageToggle lang={lang} onChange={onChangeLang} compact />
          </div>
        </div>

        {/* Creator Pixel Art Logo & Attribution */}
        <div className="mt-2 flex shrink-0 items-center justify-center gap-2.5 sm:gap-3 pt-1">
          <PixelCreatorLogoCanvas logo={creatorLogo} />
          <div className="flex flex-col items-start text-left leading-tight">
            <span className="font-pixel text-[9px] sm:text-[10px] uppercase tracking-wider text-[#ffd866] drop-shadow-[0_2px_0_#121620]">
              {t.createdBy}
            </span>
            <span className="mt-0.5 font-pixel text-xs sm:text-sm text-[#fff8e1] drop-shadow-[0_2px_0_#121620]">
              Arif Pradana
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#0f141f]/70 p-4">
      <div
        className={`pixel-panel w-full p-5 sm:p-6 text-center ${
          isVictoryEnding || (gameState === 'LEVEL_COMPLETE' && hud.pendingMagicUpgrade)
            ? 'max-w-md sm:max-w-2xl'
            : 'max-w-sm sm:max-w-md'
        }`}
      >
        {gameState === 'PAUSED' && (
          <>
            <h2 className="font-pixel text-xl text-[#ffd866]">{t.pausedTitle}</h2>
            <p className="mt-2 text-sm text-slate-300">
              {t.pausedDesc(hud.loopCount)}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#465066] pt-3 font-mono-tabular text-xs">
              <div>
                <div className="text-slate-400">{t.scoreLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#a5f3fc]">{hud.score}</div>
              </div>
              <div>
                <div className="text-slate-400">{t.highestLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#ffd866]">
                  {t.regionWord} {hud.highestLevel}
                </div>
              </div>
            </div>
            <div className="mt-3 border-t border-[#465066] pt-2.5">
              <div className="font-pixel text-[10px] uppercase text-[#d8b4fe]">
                {t.magicLevelSummaryTitle}
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 font-mono-tabular text-xs font-bold">
                <div className="bg-[#1b2232] py-1 text-[#fb923c]">
                  {t.fireMagicShort} Lv.{hud.magicLevels.fire}
                </div>
                <div className="bg-[#1b2232] py-1 text-[#7dd3fc]">
                  {t.iceMagicShort} Lv.{hud.magicLevels.ice}
                </div>
                <div className="bg-[#1b2232] py-1 text-[#ffd866]">
                  {t.manaMagicShort} Lv.{hud.magicLevels.mana}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-y border-[#465066] py-2.5">
              <span className="font-pixel text-xs text-[#f5ebd3]">{t.langLabel}</span>
              <LanguageToggle lang={lang} onChange={onChangeLang} compact />
            </div>
            <div className="flex items-center justify-between border-b border-[#465066] py-2.5">
              <span className="font-pixel text-[11px] text-[#f5ebd3]">{t.bgmLabel}</span>
              <button
                type="button"
                onClick={onToggleBgm}
                className={`pixel-btn px-3 py-1 font-pixel text-[10px] ${
                  bgmMuted
                    ? 'bg-[#2d3548] text-slate-300 hover:bg-[#3a445c]'
                    : 'bg-[#3b8c50] text-white hover:bg-[#49a360]'
                }`}
              >
                {bgmMuted ? 'OFF' : 'ON'}
              </button>
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="pixel-btn w-full bg-[#3b8c50] py-2.5 font-pixel text-sm text-white hover:bg-[#49a360]"
              >
                {t.resumeGame}
              </button>
              {hud.isTrainingArena ? (
                <button
                  type="button"
                  onClick={onExitTraining}
                  className="pixel-btn w-full bg-[#0284c7] py-2.5 font-pixel text-xs text-[#f0f9ff] hover:bg-[#0ea5e9]"
                >
                  {t.trainingExitBtn}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onStartTraining}
                    className="pixel-btn flex w-full items-center justify-center gap-1.5 bg-[#0284c7] py-2.5 font-pixel text-xs text-[#f0f9ff] hover:bg-[#0ea5e9]"
                  >
                    <Swords className="h-3.5 w-3.5 text-[#bae6fd]" />
                    {t.trainingBtn}
                  </button>
                  <button
                    type="button"
                    onClick={onRetryLevel}
                    className="pixel-btn w-full bg-[#2d3548] py-2.5 font-pixel text-xs text-[#f5ebd3] hover:bg-[#3a445c]"
                  >
                    {t.retryLevelBtn}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLevelSelect}
                    className="pixel-btn w-full bg-[#334155] py-2.5 font-pixel text-xs text-[#ffd866] hover:bg-[#475569]"
                  >
                    {t.levelSelectBtn}
                    {clearedLevelsCount > 0 ? ` (${clearedLevelsCount})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={onResetProgress}
                    className="pixel-btn w-full bg-[#7f1d1d] py-2 font-pixel text-xs text-[#fee2e2] hover:bg-[#991b1b]"
                  >
                    {t.resetProgressBtn}
                  </button>
                </>
              )}
            </div>
          </>
        )}

        {isVictoryEnding && (
          <>
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-2 text-[#fde047]">
                <Trophy className="h-5 w-5" />
                <h2 className="font-pixel text-base sm:text-xl uppercase">{t.victoryTitle}</h2>
                <Trophy className="h-5 w-5" />
              </div>
              {isNewRecord ? (
                <span className="bg-[#ca8a04] px-2 py-0.5 font-pixel text-[9px] text-[#fef9c3]">
                  {t.newRecordBadge}
                </span>
              ) : null}
              <p className="mt-1 text-xs sm:text-sm text-slate-200 max-w-lg">
                {t.victoryDesc}
              </p>
            </div>

            <div className="mt-3.5 grid grid-cols-4 gap-2 border-y border-[#465066] py-3 font-mono-tabular text-xs">
              <div>
                <div className="text-slate-400">{t.rankLabel}</div>
                <div className="mt-0.5 font-pixel text-lg text-[#fde047]">{finalRank}</div>
              </div>
              <div>
                <div className="text-slate-400">{t.scoreLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#a5f3fc]">{hud.score}</div>
              </div>
              <div>
                <div className="text-slate-400">{t.timeLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#ffd866]">
                  {campMins}:{campSecs}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{t.relicsLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#7dd3fc]">
                  {totalCampaignRelics}
                </div>
              </div>
            </div>

            {onSaveLeaderboardName && lastLeaderboardEntryId ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = nameInput.trim().slice(0, 12) || 'Arif';
                  onSaveLeaderboardName(clean);
                  setNameSaved(true);
                }}
                className="mt-3 flex items-center justify-center gap-2"
              >
                <input
                  type="text"
                  maxLength={12}
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setNameSaved(false);
                  }}
                  placeholder={t.leaderboardNamePlaceholder}
                  className="w-44 border-2 border-[#465066] bg-[#131824] px-2.5 py-1.5 font-mono-tabular text-xs text-[#fff8e1] focus:border-[#ffd866] focus:outline-none"
                />
                <button
                  type="submit"
                  className={`pixel-btn px-3 py-1.5 font-pixel text-[10px] ${
                    nameSaved
                      ? 'bg-[#22543d] text-[#82e25c]'
                      : 'bg-[#eb9226] text-[#1b1614] hover:bg-[#ffa93a]'
                  }`}
                >
                  {nameSaved ? t.leaderboardSavedBadge : t.leaderboardSaveBtn}
                </button>
              </form>
            ) : null}

            <div className="mt-3 text-left">
              <div className="mb-1.5 flex items-center justify-between font-pixel text-[10px] uppercase text-[#ffd866]">
                <span>{t.leaderboardTitle}</span>
              </div>
              <div className="max-h-40 overflow-y-auto border-2 border-[#465066] bg-[#131824]/85">
                {leaderboard.length === 0 ? (
                  <p className="p-3 text-center text-xs text-slate-400">{t.leaderboardEmpty}</p>
                ) : (
                  <table className="w-full font-mono-tabular text-[11px]">
                    <thead>
                      <tr className="border-b border-[#465066] bg-[#1d2536] text-[#ffd866]">
                        <th className="px-2 py-1 text-left">{t.colRank}</th>
                        <th className="px-2 py-1 text-left">{t.colName}</th>
                        <th className="px-2 py-1 text-right">{t.colScore}</th>
                        <th className="px-2 py-1 text-right">{t.colTime}</th>
                        <th className="px-2 py-1 text-right">{t.colRelics}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.slice(0, 10).map((entry, idx) => {
                        const em = String(Math.floor(entry.totalTimeSeconds / 60)).padStart(2, '0');
                        const es = String(entry.totalTimeSeconds % 60).padStart(2, '0');
                        const isMine = entry.id === lastLeaderboardEntryId;
                        return (
                          <tr
                            key={entry.id}
                            className={`border-b border-[#252e40] ${
                              isMine ? 'bg-[#3b2e13]/75 text-[#fef08a]' : 'text-slate-200'
                            }`}
                          >
                            <td className="px-2 py-1 font-bold">
                              {idx + 1} · {entry.rank}
                            </td>
                            <td className="px-2 py-1 font-bold truncate max-w-[110px]">
                              {entry.name}
                            </td>
                            <td className="px-2 py-1 text-right text-[#a5f3fc] font-bold">
                              {entry.score}
                            </td>
                            <td className="px-2 py-1 text-right text-[#ffd866]">
                              {em}:{es}
                            </td>
                            <td className="px-2 py-1 text-right text-[#7dd3fc]">
                              {entry.totalRelics}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={onNextLevel}
                className="pixel-btn bg-[#3b8c50] py-2.5 px-2 font-pixel text-[10px] text-[#fff8e1] hover:bg-[#49a360]"
              >
                {t.continueEndlessBtn}
              </button>
              <button
                type="button"
                onClick={onRetryLevel}
                className="pixel-btn bg-[#7e22ce] py-2.5 px-2 font-pixel text-[10px] text-[#fff8e1] hover:bg-[#9333ea]"
              >
                {t.replayFinalBtn}
              </button>
              <button
                type="button"
                onClick={onOpenLevelSelect}
                className="pixel-btn bg-[#334155] py-2.5 px-2 font-pixel text-[10px] text-[#ffd866] hover:bg-[#475569]"
              >
                {t.levelSelectBtn}
              </button>
              <button
                type="button"
                onClick={onGoMainMenu ?? onResetProgress}
                className="pixel-btn bg-[#2d3548] py-2.5 px-2 font-pixel text-[10px] text-[#f5ebd3] hover:bg-[#3a445c]"
              >
                {t.mainMenuBtn}
              </button>
            </div>
          </>
        )}

        {gameState === 'LEVEL_COMPLETE' && !isVictoryEnding && (
          <>
            <h2
              className={`font-pixel text-lg sm:text-xl ${
                hud.isBonusLevel ? 'text-[#ffd866]' : 'text-[#82e25c]'
              }`}
            >
              {hud.isBonusLevel
                ? t.bonusClearedTitle(hud.loopCount)
                : t.regionClearedTitle(hud.loopCount)}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-300">
              {hud.isBonusLevel ? t.bonusClearedDesc : t.regionClearedDesc}
            </p>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 border-y border-[#465066] py-3 font-mono-tabular text-xs">
              <div>
                <div className="text-slate-400">{t.scoreLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#a5f3fc]">{hud.score}</div>
              </div>
              <div>
                <div className="text-slate-400">{t.relicsLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#5cd0ff]">
                  {hud.relics}/{hud.totalRelics}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{t.timeLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#ffd866]">
                  {mins}:{secs}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{t.enemiesLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#fb923c]">
                  {hud.defeatedHazards}
                </div>
              </div>
            </div>

            {hud.pendingMagicUpgrade ? (
              <div className="mt-4 text-left">
                <div className="mb-2 text-center font-pixel text-[11px] uppercase text-[#ffd866]">
                  {t.upgradePromptChoose}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onUpgradeMagic('fire')}
                    className="pixel-btn flex flex-col items-start gap-1.5 border-2 border-[#fb923c] bg-[#2a1c1a] p-3 text-left hover:bg-[#3b2521]"
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 font-pixel text-[10px] text-[#fb923c]">
                        <Flame className="h-4 w-4 shrink-0" />
                        {t.fireUpgradeTitle}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[#fff8e1]">
                      Lv.{hud.magicLevels.fire} → Lv.{hud.magicLevels.fire + 1}
                    </span>
                    <span className="text-[11px] leading-snug text-slate-300">
                      {t.fireUpgradeDesc}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpgradeMagic('ice')}
                    className="pixel-btn flex flex-col items-start gap-1.5 border-2 border-[#38bdf8] bg-[#162736] p-3 text-left hover:bg-[#1e354a]"
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 font-pixel text-[10px] text-[#7dd3fc]">
                        <Snowflake className="h-4 w-4 shrink-0" />
                        {t.iceUpgradeTitle}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[#fff8e1]">
                      Lv.{hud.magicLevels.ice} → Lv.{hud.magicLevels.ice + 1}
                    </span>
                    <span className="text-[11px] leading-snug text-slate-300">
                      {t.iceUpgradeDesc}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpgradeMagic('mana')}
                    className="pixel-btn flex flex-col items-start gap-1.5 border-2 border-[#facc15] bg-[#262417] p-3 text-left hover:bg-[#38341e]"
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 font-pixel text-[10px] text-[#ffd866]">
                        <Sparkles className="h-4 w-4 shrink-0" />
                        {t.manaUpgradeTitle}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[#fff8e1]">
                      Lv.{hud.magicLevels.mana} → Lv.{hud.magicLevels.mana + 1}
                    </span>
                    <span className="text-[11px] leading-snug text-slate-300">
                      {t.manaUpgradeDesc}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 border-b border-[#465066] pb-3">
                <div className="font-pixel text-[10px] uppercase text-[#d8b4fe]">
                  {t.magicLevelSummaryTitle}
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono-tabular text-xs">
                  <div
                    className={`border px-1.5 py-1.5 ${
                      hud.lastUpgradedMagic === 'fire'
                        ? 'border-[#fb923c] bg-[#3b2521]'
                        : 'border-[#394256] bg-[#1b2232]'
                    }`}
                  >
                    <div className="font-bold text-[#fb923c]">
                      {t.fireMagicShort} Lv.{hud.magicLevels.fire}
                    </div>
                    {hud.lastUpgradedMagic === 'fire' ? (
                      <div className="mt-0.5 font-pixel text-[8px] text-[#82e25c]">
                        {t.upgradeAppliedBadge}
                      </div>
                    ) : null}
                  </div>
                  <div
                    className={`border px-1.5 py-1.5 ${
                      hud.lastUpgradedMagic === 'ice'
                        ? 'border-[#38bdf8] bg-[#1e354a]'
                        : 'border-[#394256] bg-[#1b2232]'
                    }`}
                  >
                    <div className="font-bold text-[#7dd3fc]">
                      {t.iceMagicShort} Lv.{hud.magicLevels.ice}
                    </div>
                    {hud.lastUpgradedMagic === 'ice' ? (
                      <div className="mt-0.5 font-pixel text-[8px] text-[#82e25c]">
                        {t.upgradeAppliedBadge}
                      </div>
                    ) : null}
                  </div>
                  <div
                    className={`border px-1.5 py-1.5 ${
                      hud.lastUpgradedMagic === 'mana'
                        ? 'border-[#facc15] bg-[#38341e]'
                        : 'border-[#394256] bg-[#1b2232]'
                    }`}
                  >
                    <div className="font-bold text-[#ffd866]">
                      {t.manaMagicShort} Lv.{hud.magicLevels.mana}
                    </div>
                    {hud.lastUpgradedMagic === 'mana' ? (
                      <div className="mt-0.5 font-pixel text-[8px] text-[#82e25c]">
                        {t.upgradeAppliedBadge}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              {hud.pendingMagicUpgrade ? (
                <p className="font-mono-tabular text-xs font-semibold text-[#ffd866]">
                  {t.upgradeSelectFirstHint}
                </p>
              ) : null}
              <button
                type="button"
                disabled={hud.pendingMagicUpgrade}
                onClick={onNextLevel}
                className={`pixel-btn w-full py-3 font-pixel text-sm ${
                  hud.pendingMagicUpgrade
                    ? 'bg-[#334155] text-slate-400 opacity-60 cursor-not-allowed'
                    : 'bg-[#3b8c50] text-[#fff8e1] hover:bg-[#4aa360]'
                }`}
              >
                {t.nextLevel}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRetryLevel}
                  className="pixel-btn w-full bg-[#2d3548] py-2.5 font-pixel text-[11px] text-[#f5ebd3] hover:bg-[#3a445c]"
                >
                  {t.retryLevelShort}
                </button>
                <button
                  type="button"
                  onClick={onOpenLevelSelect}
                  className="pixel-btn w-full bg-[#334155] py-2.5 font-pixel text-[11px] text-[#ffd866] hover:bg-[#475569]"
                >
                  {t.levelSelectBtn}
                </button>
              </div>
              <button
                type="button"
                onClick={onResetProgress}
                className="pixel-btn w-full bg-[#7f1d1d] py-2 font-pixel text-xs text-[#fee2e2] hover:bg-[#991b1b]"
              >
                {t.resetProgressBtn}
              </button>
            </div>
          </>
        )}

        {gameState === 'GAME_OVER' && (
          <>
            <h2 className="font-pixel text-xl text-[#ff7357]">{t.gameOverTitle}</h2>
            <p className="mt-2 text-sm text-slate-300">
              {t.gameOverDesc(hud.loopCount)}
            </p>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 border-y border-[#465066] py-3 font-mono-tabular text-xs">
              <div>
                <div className="text-slate-400">{t.regionWord}</div>
                <div className="mt-0.5 text-sm font-bold text-[#ffd866]">
                  {hud.loopCount}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{t.scoreLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#a5f3fc]">{hud.score}</div>
              </div>
              <div>
                <div className="text-slate-400">{t.relicsLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#5cd0ff]">
                  {hud.relics}/{hud.totalRelics}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{t.distanceLabel}</div>
                <div className="mt-0.5 text-sm font-bold text-[#82e25c]">
                  {hud.progressPct}%
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRetryLevel}
                className="pixel-btn w-full bg-[#eb9226] py-2.5 font-pixel text-sm text-[#1b1614] hover:bg-[#ffa93a]"
              >
                {t.retryLevelBtn}
              </button>
              <button
                type="button"
                onClick={onOpenLevelSelect}
                className="pixel-btn w-full bg-[#2d3548] py-2.5 font-pixel text-xs text-[#ffd866] hover:bg-[#3a445c]"
              >
                {t.levelSelectBtn}
                {clearedLevelsCount > 0 ? ` (${clearedLevelsCount})` : ''}
              </button>
              <button
                type="button"
                onClick={onResetProgress}
                className="pixel-btn w-full bg-[#7f1d1d] py-2 font-pixel text-xs text-[#fee2e2] hover:bg-[#991b1b]"
              >
                {t.resetProgressBtn}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
