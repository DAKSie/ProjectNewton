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
      className="border-line bg-surface-raised rounded-field flex items-center gap-0.5 border-2 p-0.5"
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
            'focus-ring flex size-8 items-center justify-center rounded-[3px] transition-colors',
            theme === value
              ? 'bg-highlight text-on-color'
              : 'text-ink-muted hover:bg-accent-soft hover:text-ink',
          )}
        >
          <Icon className="size-4" strokeWidth={2.25} />
        </button>
      ))}
    </div>
  )
}
