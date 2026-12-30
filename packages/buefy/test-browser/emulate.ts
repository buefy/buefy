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

export interface DomNode {
    nodeId: number
    children?: DomNode[]
    contentDocument?: DomNode
}

/** The document of the test, which is in a frame of the page. */
export const findTestDocument = (node: DomNode): DomNode | undefined =>
    node.contentDocument ??
    node.children?.map(findTestDocument).find((document) => document !== undefined)

/**
 * The name of an element in the accessibility tree of Chromium, which is what a screen reader
 * gets. `null` in other browsers, which can't be asked.
 *
 * @remarks
 * `getByRole()` works out a name by itself, in a script on the page, so it can't tell whether the
 * browser does the same.
 */
const accessibleName: BrowserCommand<[selector: string]> = async (context, selector) => {
    if (context.page.context().browser()?.browserType().name() !== 'chromium') return null
    const cdp = await context.page.context().newCDPSession(context.page)
    try {
        const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true })
        const { nodeId } = await cdp.send('DOM.querySelector', {
            nodeId: findTestDocument(root)!.nodeId,
            selector,
        })
        const { nodes } = await cdp.send('Accessibility.getPartialAXTree', {
            nodeId,
            fetchRelatives: false,
        })
        return (nodes[0].name?.value as string | undefined) ?? ''
    } finally {
        await cdp.detach()
    }
}

export const emulateCommands = {
    emulateReducedMotion,
    emulateForcedColors,
    emulateColorScheme,
    accessibleName,
}

declare module 'vitest/browser' {
    interface BrowserCommands {
        emulateReducedMotion: (value: 'reduce' | null) => Promise<void>
        emulateForcedColors: (value: 'active' | null) => Promise<void>
        emulateColorScheme: (value: 'light' | 'dark' | null) => Promise<void>
        accessibleName: (selector: string) => Promise<string | null>
    }
}
