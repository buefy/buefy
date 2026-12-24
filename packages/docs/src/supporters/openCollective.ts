import type { Supporter, Supporters } from './types'

const API_URL = 'https://api.opencollective.com/graphql/v2'
const BACKER_TIER = 91633
const SPONSOR_TIER = 91634

const PAGE_SIZE = 100
// Requests without a key are limited to 10 per minute.
const MAX_PAGES = 8
const TIMEOUT_MS = 10_000

const QUERY = `query Supporters($limit: Int!, $offset: Int!) {
    collective(slug: "buefy") {
        tiers(limit: 50) {
            nodes { legacyId minimumAmount { valueInCents currency } }
        }
    }
    orders(
        account: { slug: "buefy" }
        filter: INCOMING
        status: [ACTIVE, PAID]
        limit: $limit
        offset: $offset
        orderBy: { field: CREATED_AT, direction: ASC }
    ) {
        totalCount
        nodes {
            status
            frequency
            tier { legacyId }
            fromAccount { slug name isIncognito imageUrl(height: 128, format: png) }
        }
    }
}`

interface Tier {
    legacyId: number
    minimumAmount: { valueInCents: number; currency: string }
}

interface Order {
    status: string
    frequency: string
    tier: { legacyId: number } | null
    fromAccount: {
        slug: string
        name: string | null
        isIncognito: boolean
        imageUrl: string | null
    } | null
}

interface Page {
    tiers: Tier[]
    orders: Order[]
    totalCount: number
}

type Group = 'sponsors' | 'backers' | 'oneTime'

type Json = Record<string, unknown>

function check(condition: unknown, what: string): asserts condition {
    if (!condition) throw new Error(`Unexpected Open Collective data: ${what}`)
}

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null
const isStringOrNull = (value: unknown) => value === null || typeof value === 'string'

function parseOrder(value: unknown): Order {
    check(isObject(value), 'order')
    const { status, frequency, tier, fromAccount: account } = value
    check(typeof status === 'string' && typeof frequency === 'string', 'order status')
    check(tier === null || (isObject(tier) && typeof tier.legacyId === 'number'), 'order tier')
    check(
        account === null ||
            (isObject(account) &&
                typeof account.slug === 'string' &&
                typeof account.isIncognito === 'boolean' &&
                isStringOrNull(account.name) &&
                isStringOrNull(account.imageUrl)),
        'order account',
    )
    return value as unknown as Order
}

function parsePage(body: unknown): Page {
    check(isObject(body) && !body.errors && isObject(body.data), 'response')
    const { collective, orders } = body.data
    check(isObject(collective) && isObject(collective.tiers), 'collective')
    check(Array.isArray(collective.tiers.nodes), 'tiers')
    check(isObject(orders) && Array.isArray(orders.nodes), 'orders')
    check(typeof orders.totalCount === 'number', 'order count')
    return {
        tiers: collective.tiers.nodes as Tier[],
        orders: orders.nodes.map(parseOrder),
        totalCount: orders.totalCount,
    }
}

async function fetchPage(offset: number): Promise<Page> {
    const request = async () => {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: QUERY, variables: { limit: PAGE_SIZE, offset } }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        if (!response.ok) throw new Error(`Open Collective answered ${response.status}`)
        return response.json()
    }
    return parsePage(await request().catch(request))
}

function minimumOf(tiers: Tier[], id: number): number {
    const amount = tiers.find((tier) => tier?.legacyId === id)?.minimumAmount
    check(amount?.currency === 'USD' && amount.valueInCents > 0, `tier ${id}`)
    return amount.valueInCents / 100
}

// Tier and status decide the group. Member records are no help: Open Collective
// marks one-time donors as active members too.
function groupOf(order: Order): Group | null {
    if (order.status === 'PAID' && order.frequency === 'ONETIME') return 'oneTime'
    if (order.status !== 'ACTIVE') return null
    return order.tier?.legacyId === SPONSOR_TIER ? 'sponsors' : 'backers'
}

function toSupporter(account: NonNullable<Order['fromAccount']>): Supporter | null {
    const name = account.name?.trim()
    if (account.isIncognito || !name || /^(guest|incognito|anonymous)$/i.test(name)) return null
    const isGuest = account.slug.startsWith('guest-')
    return {
        name,
        url: isGuest ? null : `https://opencollective.com/${encodeURIComponent(account.slug)}`,
        image: account.imageUrl,
    }
}

/** Lists each named supporter once, in the group that ranks highest. */
export function classify(orders: Order[]): Record<Group, Supporter[]> {
    const groups: Record<Group, Supporter[]> = { sponsors: [], backers: [], oneTime: [] }
    const seen = new Set<string>()
    for (const group of ['sponsors', 'backers', 'oneTime'] as const) {
        for (const order of orders) {
            const account = order.fromAccount
            if (!account || groupOf(order) !== group || seen.has(account.slug)) continue
            const supporter = toSupporter(account)
            if (!supporter) continue
            seen.add(account.slug)
            groups[group].push(supporter)
        }
    }
    return groups
}

/** Reads all public supporters. Throws unless the answer is complete and valid. */
export async function fetchSupporters(): Promise<Supporters> {
    const orders: Order[] = []
    let page: Page
    let pages = 0
    do {
        check(pages++ < MAX_PAGES, 'too many pages')
        page = await fetchPage(orders.length)
        orders.push(...page.orders)
    } while (page.orders.length > 0 && orders.length < page.totalCount)
    check(orders.length === page.totalCount, 'missing orders')

    return {
        fetchedAt: new Date().toISOString(),
        minimums: {
            backer: minimumOf(page.tiers, BACKER_TIER),
            sponsor: minimumOf(page.tiers, SPONSOR_TIER),
        },
        ...classify(orders),
    }
}
