'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '@studio/shared-types';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';

const OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  Icon: typeof Sun;
}> = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

export interface ThemeSwitcherProps {
  /** `compact` hides text labels on tight navigation bars. `toggle` provides a single-button cycle for floating pill docks. */
  variant?: 'segmented' | 'compact' | 'toggle';
  className?: string;
}

export function ThemeSwitcher({ variant = 'segmented', className }: ThemeSwitcherProps) {
  const { preference, setPreference } = useTheme();

  if (variant === 'toggle') {
    const nextTheme: Record<ThemePreference, ThemePreference> = {
      light: 'dark',
      dark: 'system',
      system: 'light',
    };
    const currentOption = OPTIONS.find((opt) => opt.value === preference) ?? {
      value: 'system' as const,
      label: 'System',
      Icon: Monitor,
    };
    const ActiveIcon = currentOption.Icon;

    return (
      <button
        type="button"
        aria-label={`Current theme: ${currentOption.label}. Click to switch theme`}
        onClick={() => setPreference(nextTheme[preference])}
        className={cn(
          'inline-flex h-7.5 w-7.5 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-hairline/80 bg-surface text-ink-muted hover:text-ink hover:bg-surface-elevated transition-all cursor-pointer',
          className,
        )}
      >
        <ActiveIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cn(
        'inline-flex items-center gap-0.5 border border-hairline bg-surface p-0.5 rounded-studio-pill',
        className,
      )}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${label} theme`}
            onClick={() => setPreference(value)}
            className={cn(
              'inline-flex min-h-8 items-center justify-center gap-1.5 rounded-studio-pill px-2.5 py-1 studio-type-mono uppercase transition-colors cursor-pointer',
              active ? 'bg-ink text-canvas' : 'text-ink-muted hover:text-ink',
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {variant === 'segmented' ? <span>{label}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
