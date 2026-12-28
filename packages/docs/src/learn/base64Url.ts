/** For text that goes into an address. */
export function toBase64Url(bytes: Uint8Array): string {
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** @throws When it is something else. */
export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
    if (!/^[\w-]+$/.test(text)) throw new Error('Not base64url')
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}
