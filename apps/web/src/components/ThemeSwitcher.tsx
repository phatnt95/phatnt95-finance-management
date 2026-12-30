'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/providers/theme-provider';

interface ThemeSwitcherProps {
  variant?: 'pill' | 'icon';
  className?: string;
}

export function ThemeSwitcher({ variant = 'pill', className = '' }: ThemeSwitcherProps) {
  const { theme, setTheme, toggleTheme } = useTheme();

  if (variant === 'icon') {
    const isDark = theme === 'dark';
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
        title={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
        className={`cursor-pointer inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${className}`}
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-slate-700" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Chọn giao diện"
      className={`grid grid-cols-2 gap-1 rounded-xl border border-border bg-background p-1 ${className}`}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={theme === 'light'}
        className={`cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
          theme === 'light'
            ? 'bg-card text-foreground shadow-sm border border-border'
            : 'text-muted-foreground hover:text-foreground border border-transparent'
        }`}
      >
        <Sun className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <span>Sáng</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={theme === 'dark'}
        className={`cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
          theme === 'dark'
            ? 'bg-card text-foreground shadow-sm border border-border'
            : 'text-muted-foreground hover:text-foreground border border-transparent'
        }`}
      >
        <Moon className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
        <span>Tối</span>
      </button>
    </div>
  );
}
