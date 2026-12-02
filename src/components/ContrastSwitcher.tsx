import { Contrast } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useDisplayTheme, type DisplayTheme } from '../theme/ThemeContext';

interface ContrastSwitcherProps {
  compact?: boolean;
  showLabel?: boolean;
  className?: string;
}

export function ContrastSwitcher({
  compact = false,
  showLabel = true,
  className = '',
}: ContrastSwitcherProps) {
  const { theme, setTheme } = useDisplayTheme();
  const { t } = useLanguage();

  const options: Array<{
    id: DisplayTheme;
    label: string;
    swatchClass: string;
  }> = [
    {
      id: 'paper',
      label: t.contrastPaper,
      swatchClass: 'bg-[#FBF9F5] border-stone-400',
    },
    {
      id: 'sepia',
      label: t.contrastSepia,
      swatchClass: 'bg-[#E8D5B0] border-[#9E8458]',
    },
    {
      id: 'night',
      label: t.contrastNight,
      swatchClass: 'bg-[#191816] border-stone-500',
    },
  ];

  return (
    <div
      role="group"
      aria-label={t.contrastGroupAria}
      className={`inline-flex flex-wrap items-center gap-2 ${className}`}
    >
      {showLabel && (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] whitespace-nowrap shrink-0">
          <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.contrastGroupLabel}</span>
        </span>
      )}

      <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1">
        {options.map((opt) => {
          const isActive = theme === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              aria-pressed={isActive}
              title={opt.label}
              className={`inline-flex items-center gap-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                compact
                  ? 'min-h-[34px] px-2.5 py-1 text-xs font-medium'
                  : 'min-h-[38px] px-3 py-1.5 text-xs font-medium'
              } ${
                isActive
                  ? 'bg-[var(--accent-active-dark)] text-[var(--accent-active-dark-text)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-3 w-3 rounded-full border shrink-0 ${opt.swatchClass}`}
              />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
