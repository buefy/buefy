import type {} from '@vitest/browser-playwright' // adds `page` to the context
import type { BrowserCommand } from 'vitest/node'

/** Sets what the user asks of the system. Use `null` to go back to the default. */
const emulateReducedMotion: BrowserCommand<[value: 'reduce' | null]> = ({ page }, value) =>
    page.emulateMedia({ reducedMotion: value })

export const emulateCommands = { emulateReducedMotion }

declare module 'vitest/browser' {
    interface BrowserCommands {
        emulateReducedMotion: (value: 'reduce' | null) => Promise<void>
    }
}
