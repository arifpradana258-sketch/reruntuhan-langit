import { BookOpen, Flame, Heart, Shield, Skull, Snowflake, Sparkles, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { TRANSLATIONS, type Language } from '../i18n/translations';

export type DialogueSpeakerKey =
  | 'hero'
  | 'bolt'
  | 'book'
  | 'mom'
  | 'narrator'
  | 'golem'
  | 'archmage'
  | 'wyvern'
  | 'colossus'
  | 'reaper'
  | 'final_boss';

export interface DialogueLine {
  speakerKey: DialogueSpeakerKey;
  text: string;
}

interface DialogueBoxProps {
  lines: DialogueLine[] | null;
  lang: Language;
  heroPortraitCanvas?: HTMLCanvasElement | null;
  finalBossPortraitCanvas?: HTMLCanvasElement | null;
  onFinish: () => void;
}

const SPEAKER_STYLE: Record<
  DialogueSpeakerKey,
  { badgeClass: string; iconClass: string; accent: string }
> = {
  hero: {
    badgeClass: 'bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#f97316]',
    iconClass: 'text-[#fef08a]',
    accent: 'text-[#dc2626]',
  },
  bolt: {
    badgeClass: 'bg-gradient-to-r from-[#ca8a04] via-[#eab308] to-[#facc15]',
    iconClass: 'text-[#fef9c3]',
    accent: 'text-[#ca8a04]',
  },
  book: {
    badgeClass: 'bg-gradient-to-r from-[#0369a1] via-[#0284c7] to-[#38bdf8]',
    iconClass: 'text-[#e0f2fe]',
    accent: 'text-[#0284c7]',
  },
  mom: {
    badgeClass: 'bg-gradient-to-r from-[#be185d] via-[#e11d48] to-[#fb7185]',
    iconClass: 'text-[#ffe4e6]',
    accent: 'text-[#e11d48]',
  },
  narrator: {
    badgeClass: 'bg-gradient-to-r from-[#1e293b] via-[#334155] to-[#475569]',
    iconClass: 'text-[#fde68a]',
    accent: 'text-[#475569]',
  },
  golem: {
    badgeClass: 'bg-gradient-to-r from-[#78350f] via-[#b45309] to-[#d97706]',
    iconClass: 'text-[#fef3c7]',
    accent: 'text-[#b45309]',
  },
  archmage: {
    badgeClass: 'bg-gradient-to-r from-[#6d28d9] via-[#9333ea] to-[#ec4899]',
    iconClass: 'text-[#f5d0fe]',
    accent: 'text-[#7c3aed]',
  },
  wyvern: {
    badgeClass: 'bg-gradient-to-r from-[#991b1b] via-[#ea580c] to-[#f59e0b]',
    iconClass: 'text-[#fef08a]',
    accent: 'text-[#c2410c]',
  },
  colossus: {
    badgeClass: 'bg-gradient-to-r from-[#1e3a8a] via-[#2563eb] to-[#eab308]',
    iconClass: 'text-[#fef08a]',
    accent: 'text-[#1d4ed8]',
  },
  reaper: {
    badgeClass: 'bg-gradient-to-r from-[#3b0764] via-[#7e22ce] to-[#14b8a6]',
    iconClass: 'text-[#99f6e4]',
    accent: 'text-[#7e22ce]',
  },
  final_boss: {
    badgeClass: 'bg-gradient-to-r from-[#2e1065] via-[#6b21a8] to-[#0f766e]',
    iconClass: 'text-[#5eead4]',
    accent: 'text-[#9333ea]',
  },
};

function resolveDialogueAsset(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${cleanPath}`;
}

const ARIF_PORTRAIT_URL = resolveDialogueAsset(
  'assets/aistudio/file_00000000b3748211a3bc54d3d88da9f6_ffcd8557.png',
);
const BOLT_PORTRAIT_URL = resolveDialogueAsset(
  'assets/aistudio/bolt_portrait_bd70b692.png',
);
const FINAL_BOSS_PORTRAIT_URL = resolveDialogueAsset(
  'assets/aistudio/final_boss_portrait_8750265f.png',
);

function removeOuterWhiteBackground(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || w === 0 || h === 0) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const isNearWhite = (idx: number) =>
    data[idx + 3] > 16 && data[idx] >= 242 && data[idx + 1] >= 242 && data[idx + 2] >= 242;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const pushIfWhite = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (data[idx + 3] <= 16 || isNearWhite(idx)) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfWhite(x, 0);
    pushIfWhite(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfWhite(0, y);
    pushIfWhite(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const idx = pos * 4;
    if (isNearWhite(idx)) {
      data[idx + 3] = 0;
    }
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) pushIfWhite(x - 1, y);
    if (x < w - 1) pushIfWhite(x + 1, y);
    if (y > 0) pushIfWhite(x, y - 1);
    if (y < h - 1) pushIfWhite(x, y + 1);
  }

  ctx.putImageData(imgData, 0, 0);
}

function HeroSpritePortrait({ canvasSource }: { canvasSource: HTMLCanvasElement | null | undefined }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [portraitReady, setPortraitReady] = useState(false);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      const canvas = ref.current;
      if (!canvas) return;
      const maxH = 320;
      const ratio = img.naturalHeight > 0 ? Math.min(1, maxH / img.naturalHeight) : 1;
      const w = Math.max(1, Math.round(img.naturalWidth * ratio));
      const h = Math.max(1, Math.round(img.naturalHeight * ratio));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      try {
        removeOuterWhiteBackground(canvas);
      } catch {
        // Keep drawn image as-is if pixel read is restricted
      }
      setPortraitReady(true);
    };
    img.onerror = () => {
      if (!active || !canvasSource) return;
      const canvas = ref.current;
      if (!canvas) return;
      canvas.width = canvasSource.width;
      canvas.height = canvasSource.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(canvasSource, 0, 0);
      setPortraitReady(true);
    };
    img.src = ARIF_PORTRAIT_URL;
    return () => {
      active = false;
    };
  }, [canvasSource]);

  return (
    <canvas
      ref={ref}
      aria-label="Arif"
      className={`pixelated pointer-events-none absolute right-2 sm:right-6 bottom-[calc(100%-22px)] z-10 h-32 sm:h-48 w-auto drop-shadow-[0_6px_12px_rgba(15,23,42,0.5)] transition-opacity duration-200 ${
        portraitReady ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

function BoltPortrait() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [portraitReady, setPortraitReady] = useState(false);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      const canvas = ref.current;
      if (!canvas) return;
      const w = Math.max(1, img.naturalWidth);
      const h = Math.max(1, img.naturalHeight);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      try {
        removeOuterWhiteBackground(canvas);
      } catch {
        // Keep image as-is if pixel read is blocked
      }
      setPortraitReady(true);
    };
    img.src = BOLT_PORTRAIT_URL;
    return () => {
      active = false;
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-label="Bolt"
      className={`pixelated pointer-events-none absolute right-2 sm:right-6 bottom-[calc(100%-22px)] z-10 h-28 sm:h-40 w-auto drop-shadow-[0_6px_12px_rgba(15,23,42,0.5)] transition-opacity duration-200 ${
        portraitReady ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

function FinalBossPortrait({ canvasSource }: { canvasSource: HTMLCanvasElement | null | undefined }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [portraitReady, setPortraitReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (canvasSource) {
      canvas.width = canvasSource.width;
      canvas.height = canvasSource.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(canvasSource, 0, 0);
        setPortraitReady(true);
      }
      return;
    }
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active || !ref.current) return;
      const c = ref.current;
      c.width = Math.max(1, img.naturalWidth);
      c.height = Math.max(1, img.naturalHeight);
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
      try {
        removeOuterWhiteBackground(c);
      } catch {
        // Ignore restriction
      }
      setPortraitReady(true);
    };
    img.src = FINAL_BOSS_PORTRAIT_URL;
    return () => {
      active = false;
    };
  }, [canvasSource]);

  return (
    <canvas
      ref={ref}
      aria-label="Penyihir Hitam Raksasa"
      className={`pixelated pointer-events-none absolute right-2 sm:right-6 bottom-[calc(100%-20px)] z-10 h-28 sm:h-36 w-auto drop-shadow-[0_6px_14px_rgba(15,23,42,0.75)] transition-opacity duration-200 ${
        portraitReady ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

function SpeakerEmblem({ speakerKey }: { speakerKey: DialogueSpeakerKey }) {
  switch (speakerKey) {
    case 'bolt':
      return <Zap className="h-3.5 w-3.5" />;
    case 'book':
      return <BookOpen className="h-3.5 w-3.5" />;
    case 'mom':
      return <Heart className="h-3.5 w-3.5" />;
    case 'golem':
      return <Shield className="h-3.5 w-3.5" />;
    case 'archmage':
      return <Snowflake className="h-3.5 w-3.5" />;
    case 'wyvern':
      return <Flame className="h-3.5 w-3.5" />;
    case 'colossus':
      return <Zap className="h-3.5 w-3.5" />;
    case 'reaper':
    case 'final_boss':
      return <Skull className="h-3.5 w-3.5" />;
    default:
      return <Sparkles className="h-3.5 w-3.5" />;
  }
}

export function DialogueBox({
  lines,
  lang,
  heroPortraitCanvas,
  finalBossPortraitCanvas,
  onFinish,
}: DialogueBoxProps) {
  const t = TRANSLATIONS[lang];
  const [lineIndex, setLineIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  useEffect(() => {
    setLineIndex(0);
    setTypedCount(0);
  }, [lines]);

  const activeLine = lines?.[lineIndex] ?? null;
  const isTyping = activeLine ? typedCount < activeLine.text.length : false;

  useEffect(() => {
    if (!activeLine || !isTyping) return;
    const id = window.setTimeout(() => {
      setTypedCount((c) => Math.min(activeLine.text.length, c + 1));
    }, 18);
    return () => window.clearTimeout(id);
  }, [activeLine, isTyping, typedCount]);

  const handleAdvance = useCallback(() => {
    if (!lines || !activeLine) return;
    if (isTyping) {
      setTypedCount(activeLine.text.length);
      return;
    }
    if (lineIndex < lines.length - 1) {
      setLineIndex((idx) => idx + 1);
      setTypedCount(0);
    } else {
      onFinish();
    }
  }, [lines, activeLine, isTyping, lineIndex, onFinish]);

  useEffect(() => {
    if (!lines || lines.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onFinish();
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [lines, onFinish, handleAdvance]);

  if (!lines || lines.length === 0 || !activeLine) return null;

  const speakerNames: Record<DialogueSpeakerKey, string> = {
    hero: t.dialogueHeroName,
    bolt: t.dialogueBoltName,
    book: t.dialogueBookName,
    mom: t.dialogueMomName,
    narrator: t.dialogueNarratorName,
    golem: t.bossGolemName,
    archmage: t.bossArchmageName,
    wyvern: t.bossWyvernName,
    colossus: t.bossColossusName,
    reaper: t.bossReaperName,
    final_boss: t.bossFinalName,
  };

  const style = SPEAKER_STYLE[activeLine.speakerKey];
  const shownText = activeLine.text.slice(0, typedCount);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#0f172a]/20 px-3 pb-4 sm:px-6 sm:pb-6 cursor-pointer"
      onClick={handleAdvance}
      role="dialog"
      aria-modal="true"
      aria-label={speakerNames[activeLine.speakerKey]}
    >
      <div
        className="relative w-full max-w-3xl select-none"
        onClick={(e) => {
          e.stopPropagation();
          handleAdvance();
        }}
      >
        {/* Character portrait peeking above the right edge (JRPG VN style) */}
        {activeLine.speakerKey === 'hero' ? (
          <HeroSpritePortrait canvasSource={heroPortraitCanvas} />
        ) : activeLine.speakerKey === 'bolt' ? (
          <BoltPortrait />
        ) : activeLine.speakerKey === 'final_boss' ? (
          <FinalBossPortrait canvasSource={finalBossPortraitCanvas} />
        ) : (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute right-4 sm:right-8 -top-9 z-10 flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/95 shadow-[0_4px_14px_rgba(15,23,42,0.45)] text-white ${style.badgeClass}`}
          >
            <SpeakerEmblem speakerKey={activeLine.speakerKey} />
          </div>
        )}

        {/* Colored Nameplate Tab overlapping top-left corner */}
        <div
          className={`absolute -top-4 left-3 sm:left-4 z-20 inline-flex items-center gap-1.5 rounded-[4px] border border-white/80 px-3.5 py-1 shadow-[0_3px_10px_rgba(15,23,42,0.3)] ${style.badgeClass}`}
        >
          <span className={style.iconClass}>
            <SpeakerEmblem speakerKey={activeLine.speakerKey} />
          </span>
          <span className="font-sans text-xs sm:text-sm font-bold tracking-wide text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">
            {speakerNames[activeLine.speakerKey]}
          </span>
        </div>

        {/* Frosted Translucent Visual-Novel Dialogue Panel */}
        <div className="relative rounded-md border-2 border-white/95 bg-white/88 px-4 pt-6 pb-4 sm:px-6 sm:pt-7 sm:pb-5 shadow-[0_10px_32px_rgba(15,23,42,0.42)] backdrop-blur-md">
          <p className="min-h-[3.25rem] sm:min-h-[3.75rem] pr-16 sm:pr-24 text-sm sm:text-base font-medium leading-relaxed text-[#1e293b]">
            {shownText}
          </p>

          {/* Bottom bar: subtle skip + pulsing advance indicator */}
          <div className="mt-1 flex items-center justify-between">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFinish();
              }}
              className="rounded px-2 py-0.5 text-[11px] font-semibold text-[#64748b] transition-colors hover:bg-[#e2e8f0]/80 hover:text-[#1e293b]"
            >
              {t.dialogueSkipBtn}
            </button>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold tabular-nums text-[#64748b]">
                {lineIndex + 1}/{lines.length}
              </span>
              <span
                aria-hidden="true"
                className={`inline-block text-xs leading-none ${style.accent} ${
                  isTyping ? 'opacity-30' : 'animate-bounce'
                }`}
              >
                ▼
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
