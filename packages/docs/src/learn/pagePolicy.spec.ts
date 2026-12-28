import { expect, it } from 'vitest'

import { protectPage } from './pagePolicy'

it('forbids other pages in frames, and cuts the way to the site that opened this one', () => {
    window.opener = { postMessage() {} }
    protectPage()
    protectPage()
    const policies = [...document.head.querySelectorAll<HTMLMetaElement>('meta[http-equiv]')]
    expect(policies.map(({ httpEquiv, content }) => [httpEquiv, content])).toEqual([
        ['Content-Security-Policy', "frame-src 'none'"],
    ])
    expect(window.opener).toBeNull()
})
