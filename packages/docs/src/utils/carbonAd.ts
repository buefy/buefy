import { ref } from 'vue'

/** The ad's script loads the ad itself after it ran. */
const WAIT_FOR_AD = 5000

/** An ad blocker, a network error, or no ad to show: don't keep room for one that never comes. */
export const isAdMissing = ref(false)

let ad: HTMLElement | undefined

/**
 * Puts the ad into an element, and loads it the first time.
 *
 * @remarks
 * There may be only one ad on a page. The sidebar and the docs menu on phones both have a place for
 * it, so the same one moves between them. Its script never loads twice: a late answer for the first
 * one would put a second ad next to the new one. So an ad that fails is gone until the page reloads.
 */
export function showAd(slot: HTMLElement) {
    ad ??= loadAd()
    slot.append(ad)
}

function loadAd() {
    const element = document.createElement('div')
    const script = document.createElement('script')
    const check = () => {
        isAdMissing.value = !element.querySelector('#carbonads')
    }
    script.async = true
    script.src = 'https://cdn.carbonads.com/carbon.js?serve=CWYITK77&placement=buefyorg'
    script.id = '_carbonads_js'
    script.onerror = check
    // On a page without a place for the ad, the script doesn't find itself, and none will come
    script.onload = () => (element.isConnected ? setTimeout(check, WAIT_FOR_AD) : check())
    element.append(script)
    return element
}
