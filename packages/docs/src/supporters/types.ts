export interface Supporter {
    name: string
    /** Public Open Collective profile. Guests have none. */
    url: string | null
    image: string | null
}

export interface Supporters {
    /** When Open Collective confirmed this data, as an ISO date. */
    fetchedAt: string
    /** Lowest monthly amounts, in US dollars. */
    minimums: { backer: number; sponsor: number }
    sponsors: Supporter[]
    backers: Supporter[]
    oneTime: Supporter[]
}
