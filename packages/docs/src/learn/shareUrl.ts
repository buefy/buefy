import { fromBase64Url, toBase64Url } from './base64Url'
import { CODE_HASH } from './codeHash'
import { MAIN_FILE, readProject } from './project'
import type { Project } from './project'

/** Version of the format. Another one gets another number, so that old links keep working. */
const FORMAT = '1.'
/** Longer addresses don't survive chats and mail. No honest link comes close. */
const MAX_HASH_LENGTH = 64 * 1024
/** A hash of the size above could unpack to 60 MB. A little more than the files may have. */
const MAX_UNPACKED_BYTES = 256 * 1024

export interface SharedCode {
    files: Project
    /** The file that was open. */
    open: string
    /** The Buefy that the code was written with, or `null` if the link has no valid version. */
    version: string | null
}

/** Sends the bytes through the stream, and stops as soon as more than `limit` come out. */
async function pipe(
    bytes: Uint8Array<ArrayBuffer>,
    transform: CompressionStream | DecompressionStream,
    limit = Infinity,
): Promise<Uint8Array<ArrayBuffer>> {
    const writer = transform.writable.getWriter()
    // Failures also arrive at the reader below
    writer.write(bytes).catch(() => {})
    writer.close().catch(() => {})

    const reader = transform.readable.getReader()
    const chunks: Uint8Array[] = []
    let length = 0
    for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        length += value.length
        if (length > limit) {
            reader.cancel().catch(() => {})
            throw new Error('Too large')
        }
        chunks.push(value)
    }
    const result = new Uint8Array(length)
    let offset = 0
    for (const chunk of chunks) {
        result.set(chunk, offset)
        offset += chunk.length
    }
    return result
}

/**
 * Returns the hash of a link to this code, or `null` if it is too long for one. The part behind
 * the `#` never reaches a server.
 */
export async function encodeCode(
    { files, open }: Omit<SharedCode, 'version'>,
    version: string,
): Promise<string | null> {
    if (!readProject(files)) return null
    const bytes = new TextEncoder().encode(JSON.stringify({ b: version, f: files, o: open }))
    if (bytes.length > MAX_UNPACKED_BYTES) return null
    const packed = await pipe(bytes, new CompressionStream('deflate-raw'))
    const hash = CODE_HASH + FORMAT + toBase64Url(packed)
    return hash.length > MAX_HASH_LENGTH ? null : hash
}

/**
 * Reads the code from the hash of an address.
 *
 * Anybody can write such a link. This limits its size and takes nothing but the files and
 * the version. The caller must not run the code before the reader has asked for it.
 *
 * @throws When the hash has no code, is cut off or too large, or was made by a later format.
 */
export async function decodeCode(hash: string): Promise<SharedCode> {
    const start = CODE_HASH + FORMAT
    if (hash.length > MAX_HASH_LENGTH || !hash.startsWith(start)) throw new Error('Not readable')
    const bytes = await pipe(
        fromBase64Url(hash.slice(start.length)),
        new DecompressionStream('deflate-raw'),
        MAX_UNPACKED_BYTES,
    )
    const content: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    const own = (key: string): unknown =>
        typeof content === 'object' && content !== null && Object.hasOwn(content, key)
            ? (content as Record<string, unknown>)[key]
            : undefined
    const [files, version, open] = [readProject(own('f')), own('b'), own('o')]
    if (!files) throw new Error('No code')
    const isVersion = typeof version === 'string' && /^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)
    const isOpen = typeof open === 'string' && Object.hasOwn(files, open)
    return {
        files,
        open: isOpen ? open : MAIN_FILE,
        version: isVersion && version.length < 30 ? version : null,
    }
}
