export interface Announcement {
    /** Unique per announcement. Dismissals are remembered under this ID, so never reuse one. */
    id: string
    enabled: boolean
    title: string
    description: string
    actionLabel: string
    url: string
    /** First moment it is shown, in UTC. */
    startsAt: string
    /** First moment it is no longer shown, in UTC. */
    endsAt: string
    /** Text of the link in the footer's Community section. */
    footerLabel: string
    /** What screen readers call the dismiss button. */
    dismissLabel: string
}

// The announcement above the navigation and its footer link. To announce something else,
// replace these values and give it a new `id`. Set `enabled` to false to hide both early.
const announcement: Announcement = {
    id: 'developer-survey-2027',
    enabled: true,
    title: 'Help shape Buefy in 2027.',
    description: 'Take our 5-minute developer survey.',
    actionLabel: 'Take the survey',
    url: 'https://forms.cloud.microsoft/r/39Rr3JSnse',
    startsAt: '2026-12-24T00:00:00Z',
    endsAt: '2027-02-01T00:00:00Z',
    footerLabel: '2027 Developer Survey',
    dismissLabel: 'Dismiss developer survey announcement',
}

export default announcement
