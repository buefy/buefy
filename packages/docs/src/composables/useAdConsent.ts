import { computed, ref } from 'vue'
import { readStorage, writeStorage } from '@/utils/storage'

export type AdConsent = 'granted' | 'denied'

const STORAGE_KEY = 'ad-consent'

// Bump this when the ad network or what it stores changes, so that everyone is asked again.
const CONSENT_VERSION = 1

// Frequency-capping cookies that Carbon Ads sets on this domain.
const AD_COOKIES = ['_bsap_daycap', '_bsap_lifecap']

function readConsent(): AdConsent | null {
    try {
        const { version, value } = JSON.parse(readStorage(STORAGE_KEY) ?? '{}')
        if (version !== CONSENT_VERSION) return null
        return value === 'granted' || value === 'denied' ? value : null
    } catch {
        return null
    }
}

const stored = ref<AdConsent | null>(readConsent())

// https://www.w3.org/TR/gpc/
const isGpcEnabled =
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true

// Global Privacy Control always wins, so nobody who sends it is asked or shown ads.
// `null` means the visitor has not chosen yet, and no ad code may load.
const consent = computed<AdConsent | null>(() => (isGpcEnabled ? 'denied' : stored.value))

function setConsent(value: AdConsent): void {
    stored.value = value
    writeStorage(STORAGE_KEY, JSON.stringify({ version: CONSENT_VERSION, value }))
    if (value === 'denied') {
        AD_COOKIES.forEach((name) => {
            document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`
        })
    }
}

export function useAdConsent() {
    return { consent, isGpcEnabled, setConsent }
}
