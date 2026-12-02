import { useCallback, useEffect, useRef, useState } from 'react'

export type Theme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'sarojastra_theme'
const THEME_EVENT = 'sarojastra-theme-change'

export function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'
  const saved = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
    root.setAttribute('data-theme', 'dark')
  } else {
    root.classList.remove('dark')
    root.setAttribute('data-theme', 'light')
  }
  localStorage.setItem(THEME_STORAGE_KEY, theme)
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    const initial = getInitialTheme()
    applyTheme(initial)
    return initial
  })
  const themeRef = useRef<Theme>(theme)
  themeRef.current = theme

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    const onCustom = (e: Event) => {
      const next = (e as CustomEvent<Theme>).detail
      if ((next === 'dark' || next === 'light') && next !== themeRef.current) {
        setThemeState(next)
      }
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
        setThemeState(e.newValue)
      }
    }
    window.addEventListener(THEME_EVENT, onCustom)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(THEME_EVENT, onCustom)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const setTheme = useCallback((next: Theme | ((prev: Theme) => Theme)) => {
    const resolved = typeof next === 'function' ? next(themeRef.current) : next
    themeRef.current = resolved
    applyTheme(resolved)
    setThemeState(resolved)
    window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: resolved }))
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [setTheme])

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  }
}
