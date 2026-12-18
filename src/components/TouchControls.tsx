import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flame } from 'lucide-react';
import { useRef, useState } from 'react';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface TouchControlsProps {
  lang: Language;
  attackLocked?: boolean;
  onAction: (action: 'left' | 'right' | 'down' | 'jump' | 'attack', pressed: boolean) => void;
}

export function TouchControls({ lang, attackLocked = false, onAction }: TouchControlsProps) {
  const t = TRANSLATIONS[lang];
  const [crouchLocked, setCrouchLocked] = useState(false);
  const downHeldRef = useRef(false);
  const crouchLockedRef = useRef(false);
  const movedDuringDownHoldRef = useRef(false);

  const bindDirectionTouch = (action: 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (downHeldRef.current) {
        movedDuringDownHoldRef.current = true;
      }
      onAction(action, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onAction(action, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onAction(action, false);
    },
  });

  const bindDownTouch = () => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      downHeldRef.current = true;
      movedDuringDownHoldRef.current = false;
      onAction('down', true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      downHeldRef.current = false;
      if (movedDuringDownHoldRef.current) {
        crouchLockedRef.current = false;
        setCrouchLocked(false);
        onAction('down', false);
      } else {
        const nextLocked = !crouchLockedRef.current;
        crouchLockedRef.current = nextLocked;
        setCrouchLocked(nextLocked);
        onAction('down', nextLocked);
      }
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      downHeldRef.current = false;
      if (!crouchLockedRef.current) {
        onAction('down', false);
      }
    },
  });

  const bindActionTouch = (action: 'jump' | 'attack') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (action === 'jump' && crouchLockedRef.current) {
        crouchLockedRef.current = false;
        setCrouchLocked(false);
        onAction('down', false);
      }
      onAction(action, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onAction(action, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onAction(action, false);
    },
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 sm:p-6">
      {/* Left Cluster: Move Left / Crouch (Tap-Toggle + Hold) / Move Right */}
      <div className="pointer-events-auto flex items-end gap-2">
        <button
          type="button"
          aria-label={t.moveLeftAria}
          {...bindDirectionTouch('left')}
          className="pixel-btn touch-none select-none flex h-13 w-13 sm:h-14 sm:w-14 items-center justify-center bg-[#2b3347]/85 text-[#f5ebd3] active:bg-[#4f8fba]"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>

        <button
          type="button"
          aria-label={t.crouchLabel}
          aria-pressed={crouchLocked}
          {...bindDownTouch()}
          className={`pixel-btn touch-none select-none flex h-13 w-14 sm:h-14 sm:w-15 flex-col items-center justify-center transition-colors ${
            crouchLocked
              ? 'bg-[#d98324] text-[#fff8e1]'
              : 'bg-[#2b3347]/85 text-[#f5ebd3] active:bg-[#d98324]'
          }`}
        >
          <ArrowDown className="h-5 w-5" />
          <span className="font-pixel text-[8px] leading-none">
            {crouchLocked ? `${t.crouchLabel}*` : t.crouchLabel}
          </span>
        </button>

        <button
          type="button"
          aria-label={t.moveRightAria}
          {...bindDirectionTouch('right')}
          className="pixel-btn touch-none select-none flex h-13 w-13 sm:h-14 sm:w-14 items-center justify-center bg-[#2b3347]/85 text-[#f5ebd3] active:bg-[#4f8fba]"
        >
          <ArrowRight className="h-6 w-6" />
        </button>
      </div>

      {/* Right Cluster: Attack & Jump */}
      <div className="pointer-events-auto flex items-end gap-2.5">
        <button
          type="button"
          aria-label={t.attackLabel}
          disabled={attackLocked}
          {...bindActionTouch('attack')}
          className={`pixel-btn touch-none select-none flex h-14 w-16 sm:h-16 sm:w-20 flex-col items-center justify-center gap-0.5 text-[#fff8e1] transition-opacity ${
            attackLocked
              ? 'bg-[#c94324]/45 opacity-55'
              : 'bg-[#c94324]/90 active:bg-[#ea580c]'
          }`}
        >
          <Flame className="h-5 w-5" />
          <span className="font-pixel text-[9px] leading-none">{t.attackLabel}</span>
        </button>

        <button
          type="button"
          aria-label={t.jumpLabel}
          {...bindActionTouch('jump')}
          className="pixel-btn touch-none select-none flex h-14 w-16 sm:h-16 sm:w-20 flex-col items-center justify-center gap-0.5 bg-[#3b8c50]/90 text-[#fff8e1] active:bg-[#52b86a]"
        >
          <ArrowUp className="h-5 w-5" />
          <span className="font-pixel text-[9px] leading-none">{t.jumpLabel}</span>
        </button>
      </div>
    </div>
  );
}
