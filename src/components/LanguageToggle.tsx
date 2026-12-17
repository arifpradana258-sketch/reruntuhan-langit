import type { Language } from '../i18n/translations';

interface LanguageToggleProps {
  lang: Language;
  onChange: (lang: Language) => void;
  compact?: boolean;
}

export function LanguageToggle({ lang, onChange, compact = false }: LanguageToggleProps) {
  return (
    <div
      role="group"
      aria-label="Language Switcher"
      className="inline-flex shrink-0 items-center bg-[#1b2233] p-[2px] border-2 border-[#2b2321] shadow-[0_3px_0_#181c26]"
    >
      <button
        type="button"
        onClick={() => onChange('id')}
        aria-pressed={lang === 'id'}
        className={`font-pixel leading-none transition-colors whitespace-nowrap ${
          compact ? 'px-2 py-1.5 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
        } ${
          lang === 'id'
            ? 'bg-[#eb9226] text-[#1b1614]'
            : 'bg-transparent text-[#cbd5e1] hover:bg-[#2d3548] hover:text-[#fff8e1]'
        }`}
      >
        ID
      </button>
      <span aria-hidden="true" className="px-0.5 font-pixel text-[10px] text-[#58637a]">
        |
      </span>
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={lang === 'en'}
        className={`font-pixel leading-none transition-colors whitespace-nowrap ${
          compact ? 'px-2 py-1.5 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
        } ${
          lang === 'en'
            ? 'bg-[#eb9226] text-[#1b1614]'
            : 'bg-transparent text-[#cbd5e1] hover:bg-[#2d3548] hover:text-[#fff8e1]'
        }`}
      >
        EN
      </button>
    </div>
  );
}
