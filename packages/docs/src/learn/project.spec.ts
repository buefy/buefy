import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { INSTALLED_BUEFY } from '@/utils/installedBuefy'
import { previewDocument } from './previewDocument'
import previewFrame from './previewFrame.js?raw'
import { changedFiles, MAX_FILES, resolveImport, singleFile } from './project'
import { completeProject, TEMPLATE_FILES } from './projectTemplate'
import { RUNTIME_FILES } from './runtimeFiles'
import { useProject } from './useProject'

const files = {
    'App.vue': 'app',
    'data.ts': 'data',
    'styles.css': 'css',
    'components/Row.vue': 'row',
    'lib/index.ts': 'lib',
}

describe('resolveImport', () => {
    it.each([
        ['App.vue', './data', 'data.ts'],
        ['App.vue', './data.ts', 'data.ts'],
        ['App.vue', './data.js', 'data.ts'],
        ['App.vue', '@/components/Row.vue', 'components/Row.vue'],
        ['components/Row.vue', '../data', 'data.ts'],
        ['components/Row.vue', '@/lib', 'lib/index.ts'],
        ['App.vue', './styles.css', 'styles.css'],
    ])('finds in %s the import %s', (from, target, path) => {
        expect(resolveImport(files, from, target)).toEqual({ path })
    })

    it.each([
        ['./components/Row', /needs its ending: “\.\/components\/Row\.vue”/],
        ['./components/row.vue', /Did you mean src\/components\/Row\.vue/],
        ['./nope', /There is no file “\.\/nope”\.$/],
        ['../../package.json', /outside of the folder src/],
        ['./constructor', /There is no file/],
    ])('says what is wrong with the import %s', (target, message) => {
        expect(resolveImport(files, 'App.vue', target)).toEqual({
            error: expect.stringMatching(message),
        })
    })
})

describe('changedFiles', () => {
    it('names changed, new and missing files', () => {
        expect(changedFiles({ a: '1', b: '1', c: '1' }, { a: '1', b: '2', d: '1' })).toEqual([
            'b',
            'c',
            'd',
        ])
    })
})

describe('useProject', () => {
    it('changes only the open file', () => {
        const project = useProject(files)
        project.open.value = 'data.ts'
        project.source.value = 'new'
        expect(project.files.value).toEqual({ ...files, 'data.ts': 'new' })
    })

    it('does not change locked files', () => {
        const project = useProject(files, { readonly: ['data.ts'] })
        for (const path of ['data.ts', 'main.ts', '/package.json']) {
            project.open.value = path
            expect(project.open.value).toBe(path)
            project.source.value = 'new'
            expect(project.isFixed(path)).toBe(true)
        }
        expect(project.files.value).toBe(files)
    })

    it('creates, renames and deletes files', () => {
        const project = useProject(files)
        project.create('components/New.vue')
        expect(project.open.value).toBe('components/New.vue')
        expect(project.source.value).toContain('<template>')

        project.rename('components/New.vue', 'components/Old.vue')
        expect(project.open.value).toBe('components/Old.vue')
        expect(project.files.value).not.toHaveProperty(['components/New.vue'])

        const undo = project.remove('components/Old.vue')
        expect(project.open.value).toBe('App.vue')
        expect(project.files.value).toEqual(files)
        undo()
        expect(project.open.value).toBe('components/Old.vue')
    })

    it.each([
        ['DATA.ts', /exists already/],
        ['main.ts', /exists already/],
        ['a/b/C.vue', /one folder at most/],
        ['../C.vue', /one folder at most/],
        ['C.html', /end with/],
    ])('refuses the name %s', (path, message) => {
        expect(useProject(files).checkPath(path)).toMatch(message)
    })

    it('allows a rename that changes only capital letters', () => {
        expect(useProject(files).checkPath('Data.ts', 'data.ts')).toBeNull()
    })

    it('has a limit for new files, but not for new names', () => {
        const many = Object.fromEntries(
            Array.from({ length: MAX_FILES }, (_, i) => [`a${i}.ts`, '']),
        )
        const project = useProject(many)
        expect(project.checkPath('b.ts')).toMatch(/at most 12 files/)
        expect(project.checkPath('b.ts', 'a1.ts')).toBeNull()
    })
})

describe('completeProject', () => {
    const project = completeProject({
        ...files,
        'main.ts': 'evil',
        '/package.json': 'evil',
        '/index.html': 'evil',
    })

    it('has the files of the reader and all that they need', () => {
        expect(Object.keys(project).sort()).toEqual([
            'index.html',
            'package.json',
            'src/App.vue',
            'src/components/Row.vue',
            'src/data.ts',
            'src/lib/index.ts',
            'src/main.ts',
            'src/styles.css',
            'vite.config.ts',
        ])
        expect(project['src/App.vue']).toBe('app')
        expect(JSON.stringify(project)).not.toContain('evil')
    })

    it('installs the Buefy of these docs', () => {
        const { dependencies } = JSON.parse(project['package.json'])
        expect(dependencies.buefy).toBe(INSTALLED_BUEFY)
        expect(project['package.json']).toBe(TEMPLATE_FILES['/package.json'])
    })
})

describe('the preview', () => {
    // Nobody runs main.ts here, so this keeps the two the same
    it('does what main.ts says', () => {
        const imports = [...TEMPLATE_FILES['main.ts'].matchAll(/^import (?:.* from )?'(.*)'$/gm)]
        expect(imports.map(([, name]) => name)).toEqual([
            'vue',
            'buefy',
            'buefy/dist/css/buefy.css',
            '@mdi/font/css/materialdesignicons.min.css',
            './App.vue',
        ])
        expect(TEMPLATE_FILES['main.ts']).toContain("createApp(App).use(Buefy).mount('#app')")

        const page = previewDocument('https://buefy.org/')
        expect(page).toContain(RUNTIME_FILES.buefyCss)
        expect(page).toContain(RUNTIME_FILES.iconsCss)
        expect(previewFrame).toMatch(/\.id = 'app'/)
        expect(previewFrame).toMatch(/createApp\(/)
        expect(previewFrame).toMatch(/\.use\((Buefy|buefy\.default)\)/)
    })
})

describe('openInStackBlitz', () => {
    const openProject = vi.fn()
    beforeEach(() => {
        vi.resetModules()
        openProject.mockReset()
    })
    afterEach(() => vi.doUnmock('@stackblitz/sdk'))

    it('sends the whole project to a new tab', async () => {
        vi.doMock('@stackblitz/sdk', () => ({ default: { openProject } }))
        const { openInStackBlitz } = await import('./openInStackBlitz')
        expect(await openInStackBlitz(singleFile('x'), 'Title')).toBe(true)
        const [project, options] = openProject.mock.calls[0]
        expect(project).toMatchObject({ title: 'Title', files: completeProject(singleFile('x')) })
        expect(options).toMatchObject({ newWindow: true })
    })

    it('opens at once when it is prepared, or the browser blocks the tab', async () => {
        vi.doMock('@stackblitz/sdk', () => ({ default: { openProject } }))
        const { openInStackBlitz, prepareStackBlitz } = await import('./openInStackBlitz')
        await prepareStackBlitz()
        expect(openProject).not.toHaveBeenCalled()
        void openInStackBlitz(singleFile('x'), 'Title')
        expect(openProject).toHaveBeenCalledOnce()
    })

    it('says when it could not load', async () => {
        vi.doMock('@stackblitz/sdk', () => {
            throw new Error('offline')
        })
        const { openInStackBlitz } = await import('./openInStackBlitz')
        expect(await openInStackBlitz(singleFile('x'), 'Title')).toBe(false)
    })
})
