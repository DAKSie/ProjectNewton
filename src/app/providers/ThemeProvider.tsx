import { useEffect, type ReactNode } from 'react'

import { applyTheme, useThemeStore } from '@/stores/themeStore'

/**
 * Keeps the <html> class in sync with the theme store and re-resolves the
 * theme when the OS preference changes while in "system" mode.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useThemeStore((s) => s.theme)

  useEffect(() => {
    applyTheme(theme)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme(useThemeStore.getState().theme)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])

  return children
}
