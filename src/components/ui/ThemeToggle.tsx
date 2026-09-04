import { Monitor, Moon, Sun } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useThemeStore, type Theme } from '@/stores/themeStore'

const options: Array<{ value: Theme; icon: typeof Sun; label: string }> = [
  { value: 'light', icon: Sun, label: 'Light theme' },
  { value: 'system', icon: Monitor, label: 'System theme' },
  { value: 'dark', icon: Moon, label: 'Dark theme' },
]

/** Linear-style segmented control for light / system / dark. */
export function ThemeToggle() {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)

  return (
    <div
      className="glass flex items-center gap-0.5 rounded-full p-1"
      role="radiogroup"
      aria-label="Theme"
    >
      {options.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
          className={cn(
            'flex size-7 items-center justify-center rounded-full transition-all duration-200',
            theme === value
              ? 'bg-surface-raised text-ink shadow-sm'
              : 'text-ink-faint hover:text-ink-muted',
          )}
        >
          <Icon className="size-3.5" />
        </button>
      ))}
    </div>
  )
}
