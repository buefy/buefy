// @vitest-environment node

import { deflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

import { CODE_HASH } from './codeHash'
import { MAIN_FILE, MAX_FILES, singleFile } from './project'
import { decodeCode, encodeCode } from './shareUrl'

const VERSION = '3.4.0-rc.2'
/** The content of a link with these files besides `App.vue`. */
const withFiles = (files: Record<string, unknown>) =>
    JSON.stringify({ f: { [MAIN_FILE]: 'x', ...files } })
const pack = (content: string | Buffer) =>
    `${CODE_HASH}1.${deflateRawSync(Buffer.from(content as string)).toString('base64url')}`

describe('links with code', () => {
    it.each(['<template>Hi</template>', '', 'é 漢字 😀 \u202e </script>', 'x\n'.repeat(5000)])(
        'keeps the code and the version',
        async (code) => {
            const files = { ...singleFile(code), 'a/B.vue': code }
            const hash = await encodeCode({ files, open: 'a/B.vue' }, VERSION)
            expect(hash).toMatch(/^#code=1\.[\w-]+$/)
            expect(await decodeCode(hash!)).toEqual({ files, open: 'a/B.vue', version: VERSION })
        },
    )

    it('has no link for code that is too long', async () => {
        expect(
            await encodeCode(
                { files: singleFile('x'.repeat(300 * 1024)), open: MAIN_FILE },
                VERSION,
            ),
        ).toBeNull()
        const random = Array.from({ length: 90_000 }, () => Math.random().toString(36)[2]).join('')
        expect(await encodeCode({ files: singleFile(random), open: MAIN_FILE }, VERSION)).toBeNull()
    })

    it.each([
        ['no hash', ''],
        ['another hash', '#props'],
        ['nothing', CODE_HASH],
        ['no version', pack(withFiles({})).replace('1.', '')],
        ['another version', pack(withFiles({})).replace('1.', '2.')],
        ['other characters', `${CODE_HASH}1.<img src=x>`],
        ['an impossible length', `${CODE_HASH}1.a`],
        ['no deflate', `${CODE_HASH}1.${Buffer.from('hello there').toString('base64url')}`],
        ['a cut link', pack(withFiles({ 'a.ts': 'x'.repeat(99) + 'abc' })).slice(0, -4)],
        ['no JSON', pack('c')],
        ['invalid UTF-8', pack(Buffer.from([0x22, 0xff, 0xfe, 0x22]))],
        ['null', pack('null')],
        ['a text', pack('"c"')],
        ['a list', pack('["c"]')],
        ['no code', pack('{"b":"3.4.0"}')],
        ['the format of one file', pack('{"c":"x"}')],
        ['no App.vue', pack('{"f":{"a.ts":"x"}}')],
        ['code that is no text', pack(withFiles({ 'a.ts': { toString: 'x' } }))],
        ['files in the prototype', pack('{"__proto__":{"f":{"App.vue":"x"}}}')],
        ['App.vue in the prototype', pack('{"f":{"__proto__":{"App.vue":"x"}}}')],
        [
            'too many files',
            pack(
                withFiles(
                    Object.fromEntries(
                        Array.from({ length: MAX_FILES }, (_, i) => [`a${i}.ts`, '']),
                    ),
                ),
            ),
        ],
        ['a long hash', `${CODE_HASH}1.${'a'.repeat(64 * 1024)}`],
    ])('refuses %s', async (_, hash) => {
        await expect(decodeCode(hash)).rejects.toThrow()
    })

    it('takes nothing but the files and a real version', async () => {
        const result = await decodeCode(
            pack(
                '{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},' +
                    '"b":"3.5.0 <a href=//example.com>","f":{"App.vue":"x"},"imports":{"vue":"//example.com"}}',
            ),
        )
        expect(result).toEqual({ files: singleFile('x'), open: MAIN_FILE, version: null })
        expect(({} as { polluted?: number }).polluted).toBeUndefined()
    })

    it.each([
        '../package.json',
        'src/../../a.ts',
        './a.ts',
        '/package.json',
        'package.json',
        'vite.config.mts',
        'main.ts',
        'a\\b.ts',
        'a/b/c.ts',
        '.a.ts',
        'a.html',
        '<img src=x>.ts',
        '__proto__',
        `${'a'.repeat(99)}.ts`,
    ])('leaves out a file with the path %s', async (path) => {
        const content = JSON.stringify({ f: { [MAIN_FILE]: 'x', ok: 'x' }, o: path })
        const { files, open } = await decodeCode(
            pack(content.replace('"ok"', JSON.stringify(path))),
        )
        expect(files).toEqual(singleFile('x'))
        expect(Object.getPrototypeOf(files)).toBe(Object.prototype)
        expect(open).toBe(MAIN_FILE)
    })

    it('stops unpacking a zip bomb', async () => {
        const bomb = pack(Buffer.alloc(40 * 1024 * 1024))
        expect(bomb.length).toBeLessThan(64 * 1024)
        const before = process.memoryUsage().arrayBuffers
        await expect(decodeCode(bomb)).rejects.toThrow('Too large')
        expect(process.memoryUsage().arrayBuffers - before).toBeLessThan(10 * 1024 * 1024)
    })
})
