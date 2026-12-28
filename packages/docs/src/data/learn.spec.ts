import { expect, it } from 'vitest'

import { findMainTracks, mainTracks, tracks } from './learn'

it('counts neither side paths nor planned tracks as all of Learn', () => {
    const [track] = tracks
    const main = { ...track, id: 'main', area: 'forms', ready: true }
    const side = { ...main, id: 'side', area: undefined }
    const planned = { ...main, id: 'planned', ready: false }
    expect(findMainTracks([side, main, planned])).toEqual([main])
    expect(mainTracks).toEqual(findMainTracks(tracks))
})
