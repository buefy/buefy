import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import { translateCommand } from './usePackageManager'

const stored = new Map<string, string>()
const blocked = () => {
    throw new Error('blocked')
}

/** Loads the site afresh, like opening a page: only what is stored carries over. */
async function openSite() {
    vi.resetModules()
    const { default: InstallCommand } = await import('@/components/InstallCommand.vue')
    const global = { directives: { highlight: {} } }
    const props = { code: 'npm install buefy' }
    const block = mount(InstallCommand, { global, props })
    const other = mount(InstallCommand, { global, props: { ...props, inline: true } })
    return {
        // Read before anything can change it, so that a flash would show
        commands: () => [block.get('pre code').text(), other.text()],
        choose: (name: string) =>
            block
                .findAll('.package-manager')
                .find((button) => button.text() === name)!
                .trigger('click'),
        pressed: () =>
            block
                .findAll('.package-manager')
                .filter((button) => button.attributes('aria-pressed') === 'true')
                .map((button) => button.text()),
    }
}

beforeEach(() => {
    stored.clear()
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => void stored.set(key, value),
    })
})
afterEach(() => vi.unstubAllGlobals())

describe('the choice of a package manager', () => {
    it('changes every command, and is there from the start of the next visit', async () => {
        const site = await openSite()
        expect(site.commands()).toEqual(['npm install buefy', 'npm install buefy'])
        expect(site.pressed()).toEqual(['npm'])

        await site.choose('pnpm')
        expect(site.commands()).toEqual(['pnpm add buefy', 'pnpm add buefy'])
        expect(site.pressed()).toEqual(['pnpm'])

        const next = await openSite()
        expect(next.commands()).toEqual(['pnpm add buefy', 'pnpm add buefy'])
        expect(next.pressed()).toEqual(['pnpm'])
    })

    it('works without storage', async () => {
        vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
        const site = await openSite()
        await site.choose('yarn')
        await nextTick()
        expect(site.commands()).toEqual(['yarn add buefy', 'yarn add buefy'])
    })

    it('ignores a name that it does not know', async () => {
        stored.set('buefy-package-manager', 'cargo')
        expect((await openSite()).pressed()).toEqual(['npm'])
    })
})

describe('translateCommand', () => {
    it.each([
        ['npm install', 'pnpm install', 'yarn install'],
        [
            'npm install vue@3 buefy@latest',
            'pnpm add vue@3 buefy@latest',
            'yarn add vue@3 buefy@latest',
        ],
        ['npm install -D sass@1', 'pnpm add -D sass@1', 'yarn add -D sass@1'],
        [
            'npm install buefy@stable --save-exact',
            'pnpm add buefy@stable --save-exact',
            'yarn add buefy@stable --exact',
        ],
        ['npm uninstall buefy bulma', 'pnpm remove buefy bulma', 'yarn remove buefy bulma'],
        ['npm run dev', 'pnpm dev', 'yarn dev'],
        [
            'npm create vite@latest my-app -- --template vue-ts --no-interactive\ncd my-app\nnpm install',
            'pnpm create vite@latest my-app --template vue-ts --no-interactive\ncd my-app\npnpm install',
            'yarn create vite my-app --template vue-ts --no-interactive\ncd my-app\nyarn install',
        ],
        [
            'npm create nuxt@latest my-app',
            'pnpm create nuxt@latest my-app',
            'yarn create nuxt my-app',
        ],
    ])('writes %s for pnpm and Yarn', (npm, pnpm, yarn) => {
        expect(translateCommand(npm, 'npm')).toBe(npm)
        expect(translateCommand(npm, 'pnpm')).toBe(pnpm)
        expect(translateCommand(npm, 'yarn')).toBe(yarn)
    })
})
