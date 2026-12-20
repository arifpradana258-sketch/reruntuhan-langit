import { ChevronLeft, ChevronRight, FastForward, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TRANSLATIONS, type Language } from '../i18n/translations';
function resolveStoryAsset(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${cleanPath}`;
}

const STORY_IMAGES = [
  resolveStoryAsset('assets/aistudio/adegan_1_acd3c7ee.png'),
  resolveStoryAsset('assets/aistudio/adegan_2_d370ee58.png'),
  resolveStoryAsset('assets/aistudio/adegan_3_9121ee4e.png'),
  resolveStoryAsset('assets/aistudio/adegan_4_86a834db.png'),
  resolveStoryAsset('assets/aistudio/adegan_5_b61fe68f.png'),
];

const ENDING_IMAGES = [
  resolveStoryAsset('assets/aistudio/adegan_1_ending_466c9d30.png'),
  resolveStoryAsset('assets/aistudio/adegan_2_ending_ab87aa40.png'),
  resolveStoryAsset('assets/aistudio/adegan_3_ending_38897d98.png'),
  resolveStoryAsset('assets/aistudio/adegan_4_ending_1c10c3a9.png'),
  resolveStoryAsset('assets/aistudio/file_0000000008d0821180174b285eab4660_1007c19f.png'),
];

interface StoryIntroOverlayProps {
  open: boolean;
  mode?: 'intro' | 'ending';
  lang: Language;
  onComplete: () => void;
  onSkip: () => void;
}

export function StoryIntroOverlay({
  open,
  mode = 'intro',
  lang,
  onComplete,
  onSkip,
}: StoryIntroOverlayProps) {
  const t = TRANSLATIONS[lang];
  const isEnding = mode === 'ending';
  const scenes = isEnding ? t.endingScenes : t.storyScenes;
  const images = isEnding ? ENDING_IMAGES : STORY_IMAGES;
  const finishLabel = isEnding ? t.endingFinishBtn : t.storyStartBtn;
  const total = scenes.length;

  const [sceneIndex, setSceneIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [fadingIn, setFadingIn] = useState(true);

  const currentScene = scenes[sceneIndex] ?? scenes[0];
  const currentImage = images[sceneIndex] ?? images[0];
  const isTyping = typedCount < currentScene.text.length;
  const isLast = sceneIndex >= total - 1;

  // Reset to scene 0 whenever opened
  useEffect(() => {
    if (open) {
      setSceneIndex(0);
      setTypedCount(0);
      setFadingIn(true);
    }
  }, [open]);

  // Brief fade-in pulse when switching scenes
  useEffect(() => {
    if (!open) return;
    setFadingIn(true);
    const id = window.setTimeout(() => setFadingIn(false), 60);
    return () => window.clearTimeout(id);
  }, [open, sceneIndex]);

  // Typewriter text progression
  useEffect(() => {
    if (!open || !isTyping) return;
    const stepMs = 18;
    const timer = window.setTimeout(() => {
      setTypedCount((prev) => Math.min(currentScene.text.length, prev + 1));
    }, stepMs);
    return () => window.clearTimeout(timer);
  }, [open, isTyping, typedCount, currentScene.text.length]);

  const handleNext = useCallback(() => {
    if (isTyping) {
      setTypedCount(currentScene.text.length);
      return;
    }
    if (isLast) {
      onComplete();
    } else {
      setSceneIndex((prev) => Math.min(total - 1, prev + 1));
      setTypedCount(0);
    }
  }, [isTyping, isLast, currentScene.text.length, total, onComplete]);

  const handlePrev = useCallback(() => {
    if (sceneIndex <= 0) return;
    setSceneIndex((prev) => prev - 1);
    setTypedCount(0);
  }, [sceneIndex]);

  // Keyboard shortcuts while story is open
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onSkip();
      } else if (e.code === 'ArrowRight' || e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        handleNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onSkip, handleNext, handlePrev]);

  if (!open) return null;

  const displayedText = currentScene.text.slice(0, typedCount);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentScene.title}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[#0b101b]/95 px-3 py-3 sm:px-6 sm:py-5"
    >
      <div className="flex w-full max-w-3xl flex-col gap-2.5 sm:gap-3.5 my-auto">
        {/* Top bar: scene title/progress + Skip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 bg-[#1e293b] border border-[#475569] px-2 py-0.5 font-mono-tabular text-[10px] sm:text-xs font-bold text-[#ffd866]">
              {sceneIndex + 1}/{total}
            </span>
            <h2 className="truncate font-pixel text-[11px] sm:text-sm uppercase tracking-wide text-[#fff8e1]">
              {currentScene.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="pixel-btn flex shrink-0 items-center gap-1.5 bg-[#2d3548] px-3 py-1.5 font-pixel text-[9px] sm:text-[10px] uppercase text-[#e2e8f0] hover:bg-[#3f4a63]"
          >
            <span>{t.storySkipBtn}</span>
            <FastForward className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Framed 16:9 pixel-art cutscene illustration */}
          <button
          type="button"
          onClick={handleNext}
          aria-label={isLast ? finishLabel : t.storyNextBtn}
          className="group relative block w-full overflow-hidden border-2 sm:border-4 border-[#5b6278] bg-[#0f172a] shadow-[0_6px_0_rgba(5,8,15,0.95)] focus:outline-none focus:border-[#ffd866] cursor-pointer"
        >
          <div className="relative aspect-[16/9] max-h-[50vh] w-full overflow-hidden">
            <img
              key={`${mode}-${sceneIndex}`}
              src={currentImage}
              alt={currentScene.title}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover transition-opacity duration-500 ${
                fadingIn ? 'opacity-20' : 'opacity-100'
              }`}
            />
            {(isEnding ? sceneIndex === 1 : sceneIndex === 3) ? (
              <div className="pointer-events-none absolute inset-0 bg-[#38bdf8]/10 animate-pulse" />
            ) : null}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0b101b]/75 to-transparent" />
          </div>
        </button>

        {/* Retro RPG Dialogue Box */}
        <div className="pixel-panel flex flex-col gap-3 p-3.5 sm:p-5 text-left">
          <div className="min-h-[4.25rem] sm:min-h-[4.75rem]">
            {currentScene.speaker ? (
              <div className="mb-1.5 inline-flex items-center gap-1.5 bg-[#0e7490] border border-[#67e8f9] px-2 py-0.5 font-pixel text-[9px] uppercase text-[#f0f9ff]">
                <Sparkles className="h-3 w-3 text-[#fef08a]" />
                <span>{currentScene.speaker}</span>
              </div>
            ) : null}
            <p
              onClick={handleNext}
              className="cursor-pointer select-none text-xs sm:text-base leading-relaxed font-medium text-[#f5ebd3]"
            >
              {displayedText}
              {isTyping ? (
                <span className="ml-0.5 inline-block h-3.5 w-2 bg-[#ffd866] align-middle animate-pulse" />
              ) : null}
            </p>
          </div>

          {/* Progress pips + Navigation controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#465066] pt-2.5 sm:pt-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {scenes.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setSceneIndex(i);
                    setTypedCount(0);
                  }}
                  className={`h-2 transition-all cursor-pointer ${
                    i === sceneIndex
                      ? 'w-6 bg-[#ffd866]'
                      : i < sceneIndex
                        ? 'w-2.5 bg-[#38bdf8]'
                        : 'w-2.5 bg-[#475569]'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={sceneIndex <= 0}
                onClick={handlePrev}
                className={`pixel-btn flex items-center gap-1 px-3 py-2 font-pixel text-[9px] sm:text-[10px] uppercase ${
                  sceneIndex <= 0
                    ? 'bg-[#1e293b] text-slate-500 opacity-60 cursor-not-allowed'
                    : 'bg-[#2d3548] text-[#f5ebd3] hover:bg-[#3f4a63]'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.storyPrevBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className={`pixel-btn flex items-center gap-1.5 px-4 sm:px-5 py-2 font-pixel text-[9px] sm:text-[10px] uppercase whitespace-nowrap ${
                  isLast && !isTyping
                    ? 'bg-[#eb9226] text-[#1b1614] hover:bg-[#ffa93a]'
                    : 'bg-[#0284c7] text-[#f0f9ff] hover:bg-[#0ea5e9]'
                }`}
              >
                <span>
                  {isLast && !isTyping ? finishLabel : t.storyNextBtn}
                </span>
                {!isLast || isTyping ? <ChevronRight className="h-3.5 w-3.5" /> : null}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
