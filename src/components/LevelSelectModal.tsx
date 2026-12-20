import { Check, MapPin, RotateCcw, Skull, X, Zap } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n/translations';
import type { ClearedLevelRecord, GameState } from '../types/game';

interface LevelSelectModalProps {
  open: boolean;
  lang: Language;
  gameState: GameState;
  currentLevel: number;
  highestLevel: number;
  score: number;
  clearedLevels: ClearedLevelRecord[];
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
  onSelectLevel,
  onResetProgress,
  onClose,
}: LevelSelectModalProps) {
  if (!open) return null;

  const t = TRANSLATIONS[lang];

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
              <MapPin className="h-4 w-4 text-[#ffd866] shrink-0" />
              <h2 className="font-pixel text-sm sm:text-base uppercase tracking-wide text-[#ffd866]">
                {t.levelSelectTitle}
              </h2>
            </div>
            <p className="mt-1 font-mono-tabular text-[11px] sm:text-xs text-slate-300">
              {t.levelSelectCount(clearedLevels.length)} · {t.highestLabel}: {t.regionWord}{' '}
              {highestLevel} · {t.scoreLabel}: {score}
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

        {/* Body: Empty state or Cleared Level Cards */}
        <div className="mt-3.5 min-h-0 flex-1 overflow-y-auto pr-1">
          {clearedLevels.length === 0 ? (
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
              {clearedLevels.map((record) => {
                const isBoss = record.level % 5 === 0;
                const isBoltRival = record.level === 4;
                const isCurrent = gameState !== 'TITLE_MENU' && record.level === currentLevel;
                const mins = String(Math.floor(record.bestTimeSeconds / 60)).padStart(2, '0');
                const secs = String(record.bestTimeSeconds % 60).padStart(2, '0');

                return (
                  <div
                    key={record.level}
                    className={`flex flex-col justify-between border-2 p-3 transition-colors ${
                      isBoltRival
                        ? 'border-[#eab308]/80 bg-[#2d2511]/85'
                        : isBoss
                          ? 'border-[#b91c1c]/80 bg-[#2a171c]/85'
                          : 'border-[#4f5970] bg-[#1f2638]/90'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-xs sm:text-sm text-[#fff8e1]">
                          {t.regionWord} {record.level}
                        </span>
                        <span className="inline-flex items-center gap-1 bg-[#22543d] px-1.5 py-0.5 font-pixel text-[8px] uppercase text-[#82e25c]">
                          <Check className="h-2.5 w-2.5" />
                          {t.levelClearedBadge}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {isBoltRival ? (
                          <span className="inline-flex items-center gap-1 bg-[#a16207] px-1.5 py-0.5 font-pixel text-[8px] text-[#fef08a]">
                            <Zap className="h-2.5 w-2.5" />
                            {t.rivalPrefix} · {t.bossBoltName}
                          </span>
                        ) : null}
                        {isBoss ? (
                          <span className="inline-flex items-center gap-1 bg-[#991b1b] px-1.5 py-0.5 font-pixel text-[8px] text-[#ffd866]">
                            <Skull className="h-2.5 w-2.5" />
                            {t.bossPrefix}
                          </span>
                        ) : null}
                        {isCurrent ? (
                          <span className="bg-[#1d4ed8] px-1.5 py-0.5 font-pixel text-[8px] text-[#e0f2fe]">
                            {t.levelCurrentBadge}
                          </span>
                        ) : null}
                      </div>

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
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectLevel(record.level)}
                      className="pixel-btn mt-3 flex w-full items-center justify-center gap-1.5 bg-[#3b8c50] py-2 font-pixel text-[11px] uppercase text-[#fff8e1] hover:bg-[#49a360]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t.levelReplayBtn}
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
