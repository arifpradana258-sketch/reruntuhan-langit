import { Check, LockOpen, MapPin, Play, RotateCcw, Skull, Sparkles, Trophy, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isBonusLevelNumber } from '../engine/levelData';
import { FINAL_BOSS_LEVEL } from '../engine/progressStorage';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import type { ClearedLevelRecord, GameState, LeaderboardEntry } from '../types/game';

interface LevelSelectModalProps {
  open: boolean;
  lang: Language;
  gameState: GameState;
  currentLevel: number;
  highestLevel: number;
  score: number;
  clearedLevels: ClearedLevelRecord[];
  leaderboard?: LeaderboardEntry[];
  sealsCollected?: number;
  initialTab?: 'levels' | 'leaderboard';
  onSelectLevel: (level: number) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function LevelSelectModal({
  open,
  lang,
  gameState,
  currentLevel,
  highestLevel,
  score,
  clearedLevels,
  leaderboard = [],
  sealsCollected = 0,
  initialTab = 'levels',
  onSelectLevel,
  onResetProgress,
  onClose,
}: LevelSelectModalProps) {
  const [tab, setTab] = useState<'levels' | 'leaderboard'>(initialTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const t = TRANSLATIONS[lang];
  const clearedByLevel = new Map<number, ClearedLevelRecord>(
    clearedLevels.map((r) => [r.level, r]),
  );
  const maxUnlocked = Math.max(
    highestLevel,
    currentLevel,
    ...clearedLevels.map((r) => r.level),
  );
  const showEmptyState = clearedLevels.length === 0 && highestLevel <= 1;
  const levelNumbers = showEmptyState
    ? []
    : Array.from({ length: maxUnlocked }, (_, i) => i + 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090d16]/80 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t.levelSelectTitle}
    >
      <div className="pixel-panel flex max-h-[86vh] w-full max-w-lg flex-col p-4 sm:p-6 text-left">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#465066] pb-3">
          <div>
            <div className="flex items-center gap-2">
              {tab === 'leaderboard' ? (
                <Trophy className="h-4 w-4 text-[#ffd866] shrink-0" />
              ) : (
                <MapPin className="h-4 w-4 text-[#ffd866] shrink-0" />
              )}
              <h2 className="font-pixel text-sm sm:text-base uppercase tracking-wide text-[#ffd866]">
                {tab === 'leaderboard' ? t.leaderboardTitle : t.levelSelectTitle}
              </h2>
            </div>
            <p className="mt-1 font-mono-tabular text-[11px] sm:text-xs text-slate-300">
              {t.sealProgressLabel(sealsCollected, 5)} · {t.scoreLabel}: {score}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.levelCloseBtn}
            className="pixel-btn flex h-8 w-8 shrink-0 items-center justify-center bg-[#2d3548] text-[#f5ebd3] hover:bg-[#3a445c]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('levels')}
            className={`pixel-btn py-2 font-pixel text-[11px] uppercase ${
              tab === 'levels'
                ? 'bg-[#eb9226] text-[#1b1614]'
                : 'bg-[#2d3548] text-slate-300 hover:bg-[#3a445c]'
            }`}
          >
            {t.tabLevels} ({levelNumbers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('leaderboard')}
            className={`pixel-btn flex items-center justify-center gap-1.5 py-2 font-pixel text-[11px] uppercase ${
              tab === 'leaderboard'
                ? 'bg-[#7e22ce] text-[#fff8e1]'
                : 'bg-[#2d3548] text-slate-300 hover:bg-[#3a445c]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            {t.tabLeaderboard} ({leaderboard.length})
          </button>
        </div>

        {/* Body */}
        <div className="mt-3.5 min-h-0 flex-1 overflow-y-auto pr-1">
          {tab === 'leaderboard' ? (
            leaderboard.length === 0 ? (
              <div className="flex flex-col items-center justify-center border-2 border-dashed border-[#465066] bg-[#131824]/70 px-4 py-7 text-center">
                <Trophy className="mb-2 h-6 w-6 text-[#ffd866]/70" />
                <p className="max-w-xs text-xs sm:text-sm leading-relaxed text-slate-300">
                  {t.leaderboardEmpty}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border-2 border-[#465066] bg-[#131824]/80">
                <table className="w-full font-mono-tabular text-[11px] sm:text-xs">
                  <thead>
                    <tr className="border-b-2 border-[#465066] bg-[#1d2536] text-[#ffd866]">
                      <th className="px-2.5 py-2 text-left">{t.colRank}</th>
                      <th className="px-2.5 py-2 text-left">{t.colName}</th>
                      <th className="px-2.5 py-2 text-right">{t.colScore}</th>
                      <th className="px-2.5 py-2 text-right">{t.colTime}</th>
                      <th className="px-2.5 py-2 text-right">{t.colRelics}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((entry, idx) => {
                      const em = String(Math.floor(entry.totalTimeSeconds / 60)).padStart(2, '0');
                      const es = String(entry.totalTimeSeconds % 60).padStart(2, '0');
                      return (
                        <tr
                          key={entry.id}
                          className={`border-b border-[#2b3447] ${
                            idx === 0 ? 'bg-[#3b2e13]/60 text-[#fef08a]' : 'text-slate-200'
                          }`}
                        >
                          <td className="px-2.5 py-1.5 font-bold">
                            {idx + 1} · {entry.rank}
                          </td>
                          <td className="px-2.5 py-1.5 font-bold truncate max-w-[120px]">
                            {entry.name}
                          </td>
                          <td className="px-2.5 py-1.5 text-right text-[#a5f3fc] font-bold">
                            {entry.score}
                          </td>
                          <td className="px-2.5 py-1.5 text-right text-[#ffd866]">
                            {em}:{es}
                          </td>
                          <td className="px-2.5 py-1.5 text-right text-[#7dd3fc]">
                            {entry.totalRelics}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : showEmptyState ? (
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-[#465066] bg-[#131824]/70 px-4 py-7 text-center">
              <p className="max-w-xs text-xs sm:text-sm leading-relaxed text-slate-300">
                {t.levelSelectEmpty}
              </p>
              <button
                type="button"
                onClick={() => onSelectLevel(1)}
                className="pixel-btn mt-4 bg-[#eb9226] px-5 py-2.5 font-pixel text-xs uppercase text-[#1b1614] hover:bg-[#ffa93a]"
              >
                {t.startRegionOne}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {levelNumbers.map((levelNum) => {
                const record = clearedByLevel.get(levelNum);
                const isFinalBoss = levelNum === FINAL_BOSS_LEVEL;
                const isBoss = isFinalBoss || levelNum % 5 === 0;
                const isBoltRival = levelNum === 4;
                const isShrine = isBonusLevelNumber(levelNum);
                const isCurrent = gameState !== 'TITLE_MENU' && levelNum === currentLevel;
                const mins = record
                  ? String(Math.floor(record.bestTimeSeconds / 60)).padStart(2, '0')
                  : '--';
                const secs = record
                  ? String(record.bestTimeSeconds % 60).padStart(2, '0')
                  : '--';

                return (
                  <div
                    key={levelNum}
                    className={`flex flex-col justify-between border-2 p-3 transition-colors ${
                      isBoltRival
                        ? 'border-[#eab308]/80 bg-[#2d2511]/85'
                        : isFinalBoss
                          ? 'border-[#9333ea]/85 bg-[#241333]/90'
                          : isBoss
                            ? 'border-[#b91c1c]/80 bg-[#2a171c]/85'
                            : isShrine
                              ? 'border-[#0284c7]/75 bg-[#12263a]/85'
                              : 'border-[#4f5970] bg-[#1f2638]/90'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-xs sm:text-sm text-[#fff8e1]">
                          {t.regionWord} {levelNum}
                        </span>
                        {record ? (
                          <span className="inline-flex items-center gap-1 bg-[#22543d] px-1.5 py-0.5 font-pixel text-[8px] uppercase text-[#82e25c]">
                            <Check className="h-2.5 w-2.5" />
                            {t.levelClearedBadge}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-[#78350f] px-1.5 py-0.5 font-pixel text-[8px] uppercase text-[#ffd866]">
                            <LockOpen className="h-2.5 w-2.5" />
                            {t.levelUnlockedBadge}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {isBoltRival ? (
                          <span className="inline-flex items-center gap-1 bg-[#a16207] px-1.5 py-0.5 font-pixel text-[8px] text-[#fef08a]">
                            <Zap className="h-2.5 w-2.5" />
                            {t.rivalPrefix} · {t.bossBoltName}
                          </span>
                        ) : null}
                        {isFinalBoss ? (
                          <span className="inline-flex items-center gap-1 bg-[#6b21a8] px-1.5 py-0.5 font-pixel text-[8px] text-[#f3e8ff]">
                            <Skull className="h-2.5 w-2.5" />
                            {t.finalBossBadge}
                          </span>
                        ) : isBoss ? (
                          <span className="inline-flex items-center gap-1 bg-[#991b1b] px-1.5 py-0.5 font-pixel text-[8px] text-[#ffd866]">
                            <Skull className="h-2.5 w-2.5" />
                            {t.bossPrefix}
                          </span>
                        ) : null}
                        {isShrine ? (
                          <span className="inline-flex items-center gap-1 bg-[#0369a1] px-1.5 py-0.5 font-pixel text-[8px] text-[#e0f2fe]">
                            <Sparkles className="h-2.5 w-2.5" />
                            {t.manaShrineBadge}
                          </span>
                        ) : null}
                        {isCurrent ? (
                          <span className="bg-[#1d4ed8] px-1.5 py-0.5 font-pixel text-[8px] text-[#e0f2fe]">
                            {t.levelCurrentBadge}
                          </span>
                        ) : null}
                      </div>

                      {record ? (
                        <div className="mt-2.5 flex items-center justify-between font-mono-tabular text-[11px] text-slate-300">
                          <span>
                            {t.relicsLabel}:{' '}
                            <strong className="text-[#5cd0ff]">
                              {record.bestRelics}/{record.totalRelics}
                            </strong>
                          </span>
                          <span>
                            {t.timeLabel}:{' '}
                            <strong className="text-[#ffd866]">
                              {mins}:{secs}
                            </strong>
                          </span>
                        </div>
                      ) : (
                        <div className="mt-2.5 flex items-center justify-between font-mono-tabular text-[11px] text-slate-400">
                          <span>
                            {t.relicsLabel}: <strong>--</strong>
                          </span>
                          <span>
                            {t.timeLabel}: <strong>--:--</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectLevel(levelNum)}
                      className={`pixel-btn mt-3 flex w-full items-center justify-center gap-1.5 py-2 font-pixel text-[11px] uppercase ${
                        record
                          ? 'bg-[#3b8c50] text-[#fff8e1] hover:bg-[#49a360]'
                          : 'bg-[#eb9226] text-[#1b1614] hover:bg-[#ffa93a]'
                      }`}
                    >
                      {record ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t.levelReplayBtn}
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          {t.levelPlayBtn}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t-2 border-[#465066] pt-3">
          {clearedLevels.length > 0 || highestLevel > 1 || score > 0 ? (
            <button
              type="button"
              onClick={onResetProgress}
              className="pixel-btn bg-[#7f1d1d] px-3.5 py-2 font-pixel text-xs text-[#fee2e2] hover:bg-[#991b1b]"
            >
              {t.resetProgressBtn}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#2d3548] px-4 py-2 font-pixel text-xs text-[#f5ebd3] hover:bg-[#3a445c]"
          >
            {t.levelCloseBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
