import { ref } from 'vue'
import { readStorage, removeStorage, writeStorage } from '@/utils/storage'

type Theme = 'light' | 'dark'
export type ThemePreference = Theme | 'system'

const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

// Nothing stored means "system", also for public/js/theme-init.js
function readPreference(): ThemePreference {
    const stored = readStorage('theme')
    return stored === 'light' || stored === 'dark' ? stored : 'system'
}

// Shared by every page. Also keeps the choice until a reload when storage is blocked.
const preference = ref(readPreference())
const isLight = ref(getTheme() === 'light')

/** The theme to show: the visitor's choice, or else the one of the system. */
function getTheme(): Theme {
    if (preference.value !== 'system') return preference.value
    return systemDark.matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme): void {
    isLight.value = theme === 'light'
    document.documentElement.classList.add('no-transition')
    document.documentElement.setAttribute('data-theme', theme)
    requestAnimationFrame(() =>
        requestAnimationFrame(() => {
            document.documentElement.classList.remove('no-transition')
        }),
    )
}

// Stores the choice, so only call this when the visitor picks one.
function setPreference(value: ThemePreference): void {
    preference.value = value
    if (value === 'system') removeStorage('theme')
    else writeStorage('theme', value)
    applyTheme(getTheme())
}

// Never removed: this module lives as long as the page
systemDark.addEventListener('change', () => {
    if (preference.value === 'system') applyTheme(getTheme())
})

export function useTheme() {
    return { preference, isLight, getTheme, applyTheme, setPreference }
}
