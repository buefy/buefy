export interface LegalInfo {
    /** Legal name of whoever operates buefy.org. */
    operator: string
    /** Private contact for privacy requests. */
    privacyEmail: string
    /** Date the reviewed policy takes effect, e.g. "January 1, 2027". */
    effectiveDate: string
    /** Whether a lawyer has reviewed the policy text. */
    reviewed: boolean
    /** Date the text last changed. */
    lastUpdated: string
}

// The privacy policy is marked as a draft until the first three values are filled in and
// `reviewed` is true. Only fill in values that the project owner has confirmed.
const legal: LegalInfo = {
    operator: 'Buefy',
    privacyEmail: 'wes+buefy@wesdevpro.com',
    effectiveDate: '',
    reviewed: false,
    lastUpdated: 'December 24, 2026',
}

export default legal
