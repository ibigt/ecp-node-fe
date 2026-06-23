import { computed, readonly, ref } from 'vue'

export const THEME_LIGHT = 'light'
export const THEME_DARK = 'dark'

const STORAGE_KEY = 'cp-theme'

const themeRef = ref(THEME_LIGHT)

export function getStoredTheme() {
  if (typeof localStorage === 'undefined') return THEME_LIGHT
  return localStorage.getItem(STORAGE_KEY) === THEME_DARK ? THEME_DARK : THEME_LIGHT
}

export function applyTheme(theme) {
  const normalized = theme === THEME_DARK ? THEME_DARK : THEME_LIGHT

  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', normalized === THEME_DARK)
    document.documentElement.dataset.theme = normalized
  }

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, normalized)
  }

  themeRef.value = normalized
  return normalized
}

export function initTheme() {
  return applyTheme(getStoredTheme())
}

export function toggleTheme() {
  return applyTheme(themeRef.value === THEME_DARK ? THEME_LIGHT : THEME_DARK)
}

export function useTheme() {
  return {
    theme: readonly(themeRef),
    isDark: computed(() => themeRef.value === THEME_DARK),
    setTheme: applyTheme,
    toggleTheme,
  }
}
