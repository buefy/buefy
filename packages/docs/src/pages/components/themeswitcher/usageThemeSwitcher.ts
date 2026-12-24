// Kept in a separate file, so that Vite doesn't compile the code as project source

export const appWide = `
import Buefy from 'buefy'

app.use(Buefy, {
    defaultIconPack: 'fas',
    // The themes of every switcher that has no themes prop
    defaultThemeSwitcherThemes: [
        { value: 'light', icon: 'sun' },
        { value: 'dark', icon: 'moon' },
        { value: 'ocean', label: 'Ocean', icon: 'water' },
        { value: 'system', icon: 'desktop' },
    ],
    iconAliases: {
        // The caret of the dropdown variant
        menuDown: { type: 'css', pack: 'fas', icon: 'angle-down' },
        // Themes that have no icon of their own
        themeCustom: { type: 'css', pack: 'fas', icon: 'palette' },
    },
})
`
