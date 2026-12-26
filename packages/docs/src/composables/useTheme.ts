import { ref } from 'vue'

// Also change public/js/theme-init.js when you add a theme
export const siteThemes = [
    { value: 'light', icon: 'sun' },
    { value: 'dark', icon: 'moon' },
    { value: 'ocean', label: 'Ocean', icon: 'water' },
    { value: 'night', label: 'Night', icon: 'star', iconPack: 'far' },
    { value: 'system', icon: 'desktop' },
]
const darkThemes = ['dark', 'night']

const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
const isLight = ref(isLightShown())

function isLightShown(): boolean {
    const theme = document.documentElement.getAttribute('data-theme')
    return theme ? !darkThemes.includes(theme) : !systemDark.matches
}

/** Call this when a theme switcher has set another theme. */
function onThemeChange(): void {
    isLight.value = isLightShown()
    document.documentElement.classList.add('no-transition')
    requestAnimationFrame(() =>
        requestAnimationFrame(() => {
            document.documentElement.classList.remove('no-transition')
        }),
    )
}

// Never removed: this module lives as long as the page
systemDark.addEventListener('change', onThemeChange)

export function useTheme() {
    return { isLight, onThemeChange }
}
