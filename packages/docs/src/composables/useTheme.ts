import { ref } from 'vue'
import { readStorage, writeStorage } from '@/utils/storage'

type Theme = 'light' | 'dark'

function getTheme(): Theme {
    const stored = readStorage('theme') as Theme | null
    if (stored === 'light' || stored === 'dark') return stored
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
    return 'light'
}

const isLight = ref(getTheme() === 'light')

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

// Stores the theme, so only call this when the visitor picks one.
function setTheme(theme: Theme): void {
    writeStorage('theme', theme)
    applyTheme(theme)
}

function toggleTheme(): void {
    setTheme(isLight.value ? 'dark' : 'light')
}

export function useTheme() {
    return { isLight, getTheme, applyTheme, setTheme, toggleTheme }
}
