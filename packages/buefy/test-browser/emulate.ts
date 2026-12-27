import type {} from '@vitest/browser-playwright' // adds `page` to the context
import type { BrowserCommand } from 'vitest/node'

/** Sets what the user asks of the system. Use `null` to go back to the default. */
const emulateReducedMotion: BrowserCommand<[value: 'reduce' | null]> = ({ page }, value) =>
    page.emulateMedia({ reducedMotion: value })

/** Turns on a high contrast mode, such as the contrast themes of Windows. */
const emulateForcedColors: BrowserCommand<[value: 'active' | null]> = ({ page }, value) =>
    page.emulateMedia({ forcedColors: value })

/** Sets whether the system is light or dark. */
const emulateColorScheme: BrowserCommand<[value: 'light' | 'dark' | null]> = ({ page }, value) =>
    page.emulateMedia({ colorScheme: value })

export const emulateCommands = { emulateReducedMotion, emulateForcedColors, emulateColorScheme }

declare module 'vitest/browser' {
    interface BrowserCommands {
        emulateReducedMotion: (value: 'reduce' | null) => Promise<void>
        emulateForcedColors: (value: 'active' | null) => Promise<void>
        emulateColorScheme: (value: 'light' | 'dark' | null) => Promise<void>
    }
}
