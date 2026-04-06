import { create } from 'zustand'

export type ThemePreference = 'light' | 'dark' | 'auto'

const STORAGE_KEY = 'editoriallm_theme'

const mq = window.matchMedia('(prefers-color-scheme: dark)')

function getSystemDark() { return mq.matches }

function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true
  if (pref === 'light') return false
  return getSystemDark()
}

function applyTheme(isDark: boolean) {
  document.documentElement.setAttribute('data-bp-color-scheme', isDark ? 'dark' : 'light')
  document.documentElement.classList.toggle('bp6-dark', isDark)
}

interface ThemeStore {
  preference: ThemePreference
  isDark: boolean
  setPreference: (p: ThemePreference) => void
}

const saved = (localStorage.getItem(STORAGE_KEY) as ThemePreference | null) ?? 'auto'
const initialIsDark = resolveIsDark(saved)
applyTheme(initialIsDark)

export const useThemeStore = create<ThemeStore>((set, get) => {
  // Listen for system theme changes (only relevant when preference is 'auto')
  mq.addEventListener('change', () => {
    if (get().preference === 'auto') {
      const isDark = getSystemDark()
      applyTheme(isDark)
      set({ isDark })
    }
  })

  return {
    preference: saved,
    isDark: initialIsDark,

    setPreference: (p) => {
      localStorage.setItem(STORAGE_KEY, p)
      const isDark = resolveIsDark(p)
      applyTheme(isDark)
      set({ preference: p, isDark })
    },
  }
})
