import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flame, Shield, Snowflake, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface TouchControlsProps {
  lang: Language;
  attackLocked?: boolean;
  shieldAvailable: boolean;
  shieldActive: boolean;
  shieldRemaining: number;
  shieldCooldown: number;
  shieldMaxCooldown: number;
  shieldUnlocked?: boolean;
  iceAttackAvailable: boolean;
  iceAttackCooldown: number;
  iceAttackMaxCooldown: number;
  iceUnlocked?: boolean;
  finalAttackVisible?: boolean;
  finalAttackAvailable: boolean;
  onTriggerFinalAttack: () => void;
  iceRainVisible?: boolean;
  iceRainAvailable?: boolean;
  onTriggerIceRain?: () => void;
  boltAssistUnlocked?: boolean;
  boltAssistAvailable?: boolean;
  boltAssistActive?: boolean;
  boltAssistRemaining?: number;
  boltAssistCooldown?: number;
  boltAssistMaxCooldown?: number;
  boltCompanionMode?: boolean;
  onTriggerBoltAssist?: () => void;
  onAction: (action: 'left' | 'right' | 'down' | 'jump' | 'attack', pressed: boolean) => void;
  onCheatTap?: (code: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight') => void;
  onTriggerShield: () => void;
  onTriggerIceAttack: () => void;
}

export function TouchControls({
  lang,
  attackLocked = false,
  shieldAvailable,
  shieldActive,
  shieldRemaining,
  shieldCooldown,
  shieldMaxCooldown,
  shieldUnlocked = true,
  iceAttackAvailable,
  iceAttackCooldown,
  iceAttackMaxCooldown,
  iceUnlocked = true,
  finalAttackVisible = false,
  finalAttackAvailable,
  onTriggerFinalAttack,
  iceRainVisible = false,
  iceRainAvailable = false,
  onTriggerIceRain,
  boltAssistUnlocked = false,
  boltAssistAvailable = false,
  boltAssistActive = false,
  boltAssistRemaining = 0,
  boltAssistCooldown = 0,
  boltAssistMaxCooldown = 14,
  boltCompanionMode = false,
  onTriggerBoltAssist,
  onAction,
  onCheatTap,
  onTriggerShield,
  onTriggerIceAttack,
}: TouchControlsProps) {
  const t = TRANSLATIONS[lang];
  const [crouchLocked, setCrouchLocked] = useState(false);
  const [pressed, setPressed] = useState({
    left: false,
    right: false,
    jump: false,
    attack: false,
    shield: false,
    ice: false,
    bolt: false,
    final: false,
    iceRain: false,
  });

  const downHeldRef = useRef(false);
  const crouchLockedRef = useRef(false);
  const movedDuringDownHoldRef = useRef(false);
  const skillPointerTriggeredRef = useRef<{
    shield: boolean;
    ice: boolean;
    bolt: boolean;
    final: boolean;
    iceRain: boolean;
  }>({
    shield: false,
    ice: false,
    bolt: false,
    final: false,
    iceRain: false,
  });

  useEffect(() => {
    if (attackLocked) {
      setPressed((prev) =>
        prev.attack || prev.final || prev.iceRain
          ? { ...prev, attack: false, final: false, iceRain: false }
          : prev,
      );
    }
  }, [attackLocked]);

  const setKeyVisual = (key: keyof typeof pressed, isDown: boolean) => {
    setPressed((prev) => (prev[key] === isDown ? prev : { ...prev, [key]: isDown }));
  };

  const bindDirectionTouch = (action: 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (downHeldRef.current) {
        movedDuringDownHoldRef.current = true;
      }
      setKeyVisual(action, true);
      onAction(action, true);
      onCheatTap?.(action === 'left' ? 'ArrowLeft' : 'ArrowRight');
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setKeyVisual(action, false);
      onAction(action, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setKeyVisual(action, false);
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
      onCheatTap?.('ArrowDown');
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
      if (action === 'attack' && attackLocked) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (action === 'jump' && crouchLockedRef.current) {
        crouchLockedRef.current = false;
        setCrouchLocked(false);
        onAction('down', false);
      }
      setKeyVisual(action, true);
      onAction(action, true);
      if (action === 'jump') {
        onCheatTap?.('ArrowUp');
      }
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setKeyVisual(action, false);
      onAction(action, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setKeyVisual(action, false);
      onAction(action, false);
    },
  });

  const bindSkillTouch = (
    key: 'shield' | 'ice' | 'bolt' | 'final' | 'iceRain',
    available: boolean,
    trigger: () => void,
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      if (!available) return;
      skillPointerTriggeredRef.current[key] = true;
      setKeyVisual(key, true);
      trigger();
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setKeyVisual(key, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setKeyVisual(key, false);
    },
    onClick: () => {
      if (skillPointerTriggeredRef.current[key]) {
        skillPointerTriggeredRef.current[key] = false;
        return;
      }
      if (available) trigger();
    },
  });

  const shieldProgressPct =
    !shieldActive && shieldCooldown > 0 && shieldMaxCooldown > 0
      ? Math.max(0, Math.min(100, ((shieldMaxCooldown - shieldCooldown) / shieldMaxCooldown) * 100))
      : 0;

  const iceProgressPct =
    iceAttackCooldown > 0 && iceAttackMaxCooldown > 0
      ? Math.max(0, Math.min(100, ((iceAttackMaxCooldown - iceAttackCooldown) / iceAttackMaxCooldown) * 100))
      : 0;

  const boltProgressPct =
    boltAssistCooldown > 0 && boltAssistMaxCooldown > 0
      ? Math.max(0, Math.min(100, ((boltAssistMaxCooldown - boltAssistCooldown) / boltAssistMaxCooldown) * 100))
      : 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-25 flex flex-col gap-2 short-landscape:gap-1.5 touch-controls-safe">
      {/* Centered Final Attack Row (never pushes left/right thumb controls off-screen) */}
      {finalAttackVisible || iceRainVisible ? (
        <div className="pointer-events-none flex w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-1">
          {finalAttackVisible ? (
            <button
              type="button"
              disabled={!finalAttackAvailable || attackLocked}
              aria-label={t.finalAttackAria}
              {...bindSkillTouch('final', finalAttackAvailable && !attackLocked, onTriggerFinalAttack)}
              className={`pixel-touch-btn pointer-events-auto touch-none select-none flex h-9 sm:h-10 short-landscape:h-8 items-center gap-1 rounded-md px-2.5 sm:px-3 whitespace-nowrap shrink-0 ${
                !finalAttackAvailable || attackLocked
                  ? 'border-white/15 bg-[#1e293b]/28 text-white/50 opacity-60 cursor-not-allowed'
                  : pressed.final
                    ? 'border-[#fef08a]/90 bg-[#ef4444]/75 text-[#fff8e1] scale-[0.96]'
                    : 'border-[#fecaca]/60 bg-[#dc2626]/42 text-[#fff8e1]'
              }`}
            >
              <Flame className="pixel-touch-shadow h-3.5 w-3.5 shrink-0 text-[#ffd866]" />
              <span className="pixel-touch-shadow font-pixel text-[7.5px] sm:text-[9px] tracking-wide uppercase whitespace-nowrap">
                {t.finalAttackBtn}
              </span>
            </button>
          ) : null}

          {iceRainVisible ? (
            <button
              type="button"
              disabled={!iceRainAvailable || attackLocked}
              aria-label={t.iceRainAttackAria}
              {...bindSkillTouch(
                'iceRain',
                Boolean(iceRainAvailable) && !attackLocked,
                () => onTriggerIceRain?.(),
              )}
              className={`pixel-touch-btn pointer-events-auto touch-none select-none flex h-9 sm:h-10 short-landscape:h-8 items-center gap-1 rounded-md px-2.5 sm:px-3 whitespace-nowrap shrink-0 ${
                !iceRainAvailable || attackLocked
                  ? 'border-white/15 bg-[#1e293b]/28 text-white/50 opacity-60 cursor-not-allowed'
                  : pressed.iceRain
                    ? 'border-[#bae6fd]/90 bg-[#0284c7]/75 text-[#f0f9ff] scale-[0.96]'
                    : 'border-[#7dd3fc]/60 bg-[#0369a1]/42 text-[#f0f9ff]'
              }`}
            >
              <Snowflake className="pixel-touch-shadow h-3.5 w-3.5 shrink-0 text-[#bae6fd]" />
              <span className="pixel-touch-shadow font-pixel text-[7.5px] sm:text-[9px] tracking-wide uppercase whitespace-nowrap">
                {t.iceRainAttackBtn}
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Main Thumb Controls Row: Left D-Pad & Right Skills/Actions */}
      <div className="pointer-events-none flex w-full items-end justify-between gap-1.5 sm:gap-2">
        {/* Left Thumb Zone: Move Left / Crouch / Move Right */}
        <div className="pointer-events-auto flex items-end gap-1 min-[400px]:gap-1.5 sm:gap-2 short-landscape:gap-2">
          <button
            type="button"
            aria-label={t.moveLeftAria}
            {...bindDirectionTouch('left')}
            className={`pixel-touch-btn touch-none select-none flex h-11 w-11 min-[400px]:h-[50px] min-[400px]:w-[50px] sm:h-14 sm:w-14 short-landscape:h-[50px] short-landscape:w-[54px] items-center justify-center rounded-md ${
              pressed.left
                ? 'border-[#bae6fd]/80 bg-[#3b82f6]/65 text-white scale-[0.96]'
                : 'border-white/28 bg-[#1b2234]/35 text-[#f5ebd3]'
            }`}
          >
            <ArrowLeft className="pixel-touch-shadow h-6 w-6" />
          </button>

          <button
            type="button"
            aria-label={t.crouchLabel}
            aria-pressed={crouchLocked}
            {...bindDownTouch()}
            className={`pixel-touch-btn touch-none select-none flex h-10 w-10 min-[400px]:h-11 min-[400px]:w-11 sm:h-[50px] sm:w-[54px] short-landscape:h-[44px] short-landscape:w-[46px] flex-col items-center justify-center gap-0.5 rounded-md ${
              crouchLocked
                ? 'border-[#fde68a]/80 bg-[#d98324]/60 text-[#fff8e1]'
                : 'border-white/28 bg-[#1b2234]/35 text-[#f5ebd3]'
            }`}
          >
            <ArrowDown className="pixel-touch-shadow h-4 w-4 sm:h-5 sm:w-5" />
            <span className="pixel-touch-shadow font-pixel text-[7px] min-[400px]:text-[7.5px] leading-none whitespace-nowrap">
              {crouchLocked ? `${t.crouchLabel}*` : t.crouchLabel}
            </span>
          </button>

          <button
            type="button"
            aria-label={t.moveRightAria}
            {...bindDirectionTouch('right')}
            className={`pixel-touch-btn touch-none select-none flex h-11 w-11 min-[400px]:h-[50px] min-[400px]:w-[50px] sm:h-14 sm:w-14 short-landscape:h-[50px] short-landscape:w-[54px] items-center justify-center rounded-md ${
              pressed.right
                ? 'border-[#bae6fd]/80 bg-[#3b82f6]/65 text-white scale-[0.96]'
                : 'border-white/28 bg-[#1b2234]/35 text-[#f5ebd3]'
            }`}
          >
            <ArrowRight className="pixel-touch-shadow h-6 w-6" />
          </button>
        </div>

        {/* Right Thumb Zone: Compact 2-Row Ergonomic Arc (Skills above Primary Attack & Jump) */}
        <div className="pointer-events-none flex flex-col items-end gap-1.5 sm:gap-2 short-landscape:gap-1.5">
          {/* Top Row: Bolt Assist, Shield & Ice Attack */}
          {shieldUnlocked || iceUnlocked || boltAssistUnlocked ? (
          <div className="pointer-events-auto flex items-center justify-end gap-1 min-[400px]:gap-1.5 sm:gap-2 short-landscape:gap-1.5">
          {boltAssistUnlocked ? (
          <button
            type="button"
            disabled={!boltAssistAvailable || boltCompanionMode}
            aria-label={t.boltAssistAria}
            {...bindSkillTouch('bolt', boltAssistAvailable && !boltCompanionMode, () => onTriggerBoltAssist?.())}
            className={`pixel-touch-btn touch-none select-none relative overflow-hidden flex h-11 min-w-[60px] sm:h-11 sm:min-w-[74px] short-landscape:h-[42px] short-landscape:min-w-[68px] flex-col items-center justify-center gap-0.5 rounded-md px-1.5 sm:px-2.5 whitespace-nowrap shrink-0 ${
              boltCompanionMode || boltAssistActive
                ? 'border-[#fef08a]/90 bg-[#ca8a04]/78 text-[#fef9c3]'
                : boltAssistAvailable
                  ? pressed.bolt
                    ? 'border-[#fef9c3]/90 bg-[#eab308]/78 text-[#1c1917] scale-[0.96]'
                    : 'border-[#fde047]/65 bg-[#ca8a04]/45 text-[#fef9c3]'
                  : 'border-white/18 bg-[#0f172a]/28 text-slate-200/75 cursor-not-allowed'
            }`}
          >
            {!boltCompanionMode && !boltAssistActive && boltProgressPct > 0 ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 bg-[#facc15]/28 transition-[width] duration-100"
                style={{ width: `${boltProgressPct}%` }}
              />
            ) : null}
            <div className="relative flex items-center gap-1">
              <Zap className="pixel-touch-shadow h-3.5 w-3.5 text-[#fef08a]" />
              {boltCompanionMode ? (
                <span className="pixel-touch-shadow font-pixel text-[7.5px] font-bold text-[#fef9c3] leading-none">
                  {t.boltCompanionActive}
                </span>
              ) : boltAssistActive ? (
                <span className="pixel-touch-shadow font-mono-tabular text-[10px] font-bold text-[#fef9c3] leading-none">
                  {boltAssistRemaining.toFixed(1)}s
                </span>
              ) : boltAssistCooldown > 0 ? (
                <span className="pixel-touch-shadow font-mono-tabular text-[10px] font-bold text-[#fde047] leading-none">
                  {boltAssistCooldown.toFixed(0)}s
                </span>
              ) : null}
            </div>
            <span className="pixel-touch-shadow relative font-pixel text-[7.5px] sm:text-[8px] leading-none uppercase whitespace-nowrap">
              {t.boltAssistBtn}
            </span>
          </button>
          ) : null}

          {shieldUnlocked ? (
          <button
            type="button"
            disabled={!shieldAvailable}
            aria-label={t.shieldAria}
            {...bindSkillTouch('shield', shieldAvailable, onTriggerShield)}
            className={`pixel-touch-btn touch-none select-none relative overflow-hidden flex h-11 min-w-[66px] sm:h-11 sm:min-w-[80px] short-landscape:h-[42px] short-landscape:min-w-[74px] flex-col items-center justify-center gap-0.5 rounded-md px-1.5 sm:px-2.5 whitespace-nowrap shrink-0 ${
              shieldActive
                ? 'border-[#99f6e4]/85 bg-[#0d9488]/62 text-[#f0fdfa]'
                : shieldAvailable
                  ? pressed.shield
                    ? 'border-[#ccfbf1]/85 bg-[#14b8a6]/72 text-[#f0fdfa] scale-[0.96]'
                    : 'border-[#5eead4]/55 bg-[#0f766e]/38 text-[#f0fdfa]'
                  : 'border-white/18 bg-[#0f172a]/28 text-slate-200/75 cursor-not-allowed'
            }`}
          >
            {shieldProgressPct > 0 ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 bg-[#2dd4bf]/28 transition-[width] duration-100"
                style={{ width: `${shieldProgressPct}%` }}
              />
            ) : null}
            <div className="relative flex items-center gap-1">
              <Shield className="pixel-touch-shadow h-3.5 w-3.5 text-[#ccfbf1]" />
              {shieldActive ? (
                <span className="pixel-touch-shadow font-mono-tabular text-[10px] font-bold text-[#fef08a] leading-none">
                  {shieldRemaining.toFixed(1)}s
                </span>
              ) : shieldCooldown > 0 ? (
                <span className="pixel-touch-shadow font-mono-tabular text-[10px] font-bold text-[#5eead4] leading-none">
                  {shieldCooldown.toFixed(1)}s
                </span>
              ) : null}
            </div>
            <span className="pixel-touch-shadow relative font-pixel text-[7.5px] sm:text-[8px] leading-none uppercase whitespace-nowrap">
              {t.shieldBtn}
            </span>
          </button>
          ) : null}

          {iceUnlocked ? (
          <button
            type="button"
            disabled={!iceAttackAvailable}
            aria-label={t.iceAttackAria}
            {...bindSkillTouch('ice', iceAttackAvailable, onTriggerIceAttack)}
            className={`pixel-touch-btn touch-none select-none relative overflow-hidden flex h-11 min-w-[70px] sm:h-11 sm:min-w-[88px] short-landscape:h-[42px] short-landscape:min-w-[80px] flex-col items-center justify-center gap-0.5 rounded-md px-1.5 sm:px-2.5 whitespace-nowrap shrink-0 ${
              iceAttackAvailable
                ? pressed.ice
                  ? 'border-[#e0f2fe]/85 bg-[#0ea5e9]/72 text-[#f0f9ff] scale-[0.96]'
                  : 'border-[#bae6fd]/55 bg-[#0284c7]/38 text-[#f0f9ff]'
                : 'border-white/18 bg-[#0f172a]/28 text-slate-200/75 cursor-not-allowed'
            }`}
          >
            {iceProgressPct > 0 ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 bg-[#38bdf8]/28 transition-[width] duration-100"
                style={{ width: `${iceProgressPct}%` }}
              />
            ) : null}
            <div className="relative flex items-center gap-1">
              <Snowflake className="pixel-touch-shadow h-3.5 w-3.5 text-[#e0f2fe]" />
              {iceAttackCooldown > 0 ? (
                <span className="pixel-touch-shadow font-mono-tabular text-[10px] font-bold text-[#7dd3fc] leading-none">
                  {iceAttackCooldown.toFixed(1)}s
                </span>
              ) : null}
            </div>
            <span className="pixel-touch-shadow relative font-pixel text-[7.5px] sm:text-[8px] leading-none uppercase whitespace-nowrap">
              {t.iceAttackBtn}
            </span>
          </button>
          ) : null}
          </div>
          ) : null}

        {/* Bottom Row: Attack & Jump (Jump anchored in bottom-right thumb corner) */}
        <div className="pointer-events-auto flex items-end justify-end gap-1.5 min-[400px]:gap-2 short-landscape:gap-2">
          <button
            type="button"
            aria-label={t.attackLabel}
            disabled={attackLocked}
            {...bindActionTouch('attack')}
            className={`pixel-touch-btn touch-none select-none flex h-[50px] w-[62px] min-[400px]:h-[54px] min-[400px]:w-[72px] sm:h-[58px] sm:w-[82px] short-landscape:h-[52px] short-landscape:w-[74px] flex-col items-center justify-center gap-0.5 rounded-md ${
              attackLocked
                ? 'border-white/15 bg-[#7f1d1d]/25 text-white/50 opacity-60 cursor-not-allowed'
                : pressed.attack
                  ? 'border-[#fed7aa]/85 bg-[#ea580c]/75 text-[#fff8e1] scale-[0.96]'
                  : 'border-[#fdba74]/55 bg-[#c94324]/40 text-[#fff8e1]'
            }`}
          >
            <Flame className="pixel-touch-shadow h-5 w-5" />
            <span className="pixel-touch-shadow font-pixel text-[8.5px] sm:text-[9px] leading-none whitespace-nowrap">
              {t.attackLabel}
            </span>
          </button>

          <button
            type="button"
            aria-label={t.jumpLabel}
            {...bindActionTouch('jump')}
            className={`pixel-touch-btn touch-none select-none flex h-[54px] w-[66px] min-[400px]:h-[58px] min-[400px]:w-[76px] sm:h-[62px] sm:w-[86px] short-landscape:h-[56px] short-landscape:w-[78px] flex-col items-center justify-center gap-0.5 rounded-md ${
              pressed.jump
                ? 'border-[#bbf7d0]/85 bg-[#22c55e]/70 text-[#fff8e1] scale-[0.96]'
                : 'border-[#86efac]/55 bg-[#2e7d44]/40 text-[#fff8e1]'
            }`}
          >
            <ArrowUp className="pixel-touch-shadow h-5 w-5" />
            <span className="pixel-touch-shadow font-pixel text-[8.5px] sm:text-[9px] leading-none whitespace-nowrap">
              {t.jumpLabel}
            </span>
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}
