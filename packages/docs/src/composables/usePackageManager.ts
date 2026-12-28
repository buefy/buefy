import { ref } from 'vue'

import { readStorage, writeStorage } from '@/utils/storage'

export const packageManagers = ['npm', 'pnpm', 'yarn'] as const
export type PackageManager = (typeof packageManagers)[number]

const STORAGE_KEY = 'buefy-package-manager'

// Read before the first page renders, so that no command changes in front of the visitor
const manager = ref<PackageManager>(
    packageManagers.find((name) => name === readStorage(STORAGE_KEY)) ?? 'npm',
)

const RULES: Record<Exclude<PackageManager, 'npm'>, [RegExp, string][]> = {
    pnpm: [
        [/^npm create (\S+ \S+)( --(?= --))?/, 'pnpm create $1'],
        [/^npm install (?=\S)/, 'pnpm add '],
        [/^npm install$/, 'pnpm install'],
        [/^npm uninstall /, 'pnpm remove '],
        [/^npm run /, 'pnpm '],
    ],
    yarn: [
        // Yarn 1 always takes the newest version, and has no tag here in the guides of Vite and Nuxt
        [/^npm create ([^@\s]+)\S*( \S+)( --(?= --))?/, 'yarn create $1$2'],
        [/^npm install (?=\S)/, 'yarn add '],
        [/^npm install$/, 'yarn install'],
        [/^npm uninstall /, 'yarn remove '],
        [/^npm run /, 'yarn '],
        [/ --save-exact\b/, ' --exact'],
    ],
}

/**
 * Writes npm commands, one per line, for another package manager. A command that it doesn't know
 * stays as it is.
 */
export function translateCommand(code: string, to: PackageManager): string {
    if (to === 'npm') return code
    return code
        .split('\n')
        .map((line) =>
            RULES[to].reduce((text, [pattern, replacement]) => {
                return text.replace(pattern, replacement)
            }, line),
        )
        .join('\n')
}

/** The package manager that the visitor chose, for all commands on the site. */
export function usePackageManager() {
    return {
        manager,
        choose(name: PackageManager) {
            manager.value = name
            writeStorage(STORAGE_KEY, name)
        },
        /** Pass the command for npm. */
        commandFor: (code: string) => translateCommand(code, manager.value),
    }
}
