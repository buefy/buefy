import { ref } from 'vue'

/** The ad's script loads the ad itself after it ran. */
const WAIT_FOR_AD = 5000

/** An ad blocker, a network error, or no ad to show: don't keep room for one that never comes. */
export const isAdMissing = ref(false)

let ad: HTMLElement | null = null

/**
 * Puts the ad into an element, and loads it the first time.
 *
 * @remarks
 * There may be only one ad on a page. The sidebar and the docs menu on phones both have a place for
 * it, so the same one moves between them. With one for each, a slow script of the first would put
 * its ad next to the second.
 */
export function showAd(slot: HTMLElement) {
    ad ??= loadAd()
    slot.append(ad)
}

export function removeAd() {
    ad?.remove()
    ad = null
    isAdMissing.value = false
}

function loadAd() {
    const element = document.createElement('div')
    const script = document.createElement('script')
    const giveUp = () => {
        if (ad !== element || element.querySelector('#carbonads')) return
        // It found no place on a page without one. The next page with a place tries again.
        if (!element.isConnected) ad = null
        else isAdMissing.value = true
    }
    script.async = true
    script.src = 'https://cdn.carbonads.com/carbon.js?serve=CWYITK77&placement=buefyorg'
    script.id = '_carbonads_js'
    script.onerror = giveUp
    script.onload = () => setTimeout(giveUp, WAIT_FOR_AD)
    element.append(script)
    return element
}
