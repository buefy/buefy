export interface Row {
    id: number
    name: string
    city: string
    amount: number
    date: string
    state: string
}

export interface Node {
    id: string
    label: string
    children?: Node[]
}

/** The rows or nodes that rendered. Only a separate run counts, because counting takes time. */
export const rendered = { rows: new Set<unknown>(), nodes: 0 }

/** Not random, so that each run sorts and filters the same rows. */
export const createRows = (count: number): Row[] =>
    Array.from({ length: count }, (_, i) => ({
        id: i + 1,
        name: `Name ${(i * 7919) % count}`,
        city: ['Berlin', 'Lima', 'Oslo', 'Quito', 'Tokyo'][i % 5],
        amount: (i * 104729) % 10007,
        date: `2026-0${1 + (i % 9)}-1${i % 10}`,
        state: i % 3 ? 'open' : 'done',
    }))

/** Each 100 nodes are a root with 9 children, which have 10 children each. */
export const createNodes = (count: number): Node[] =>
    Array.from({ length: count / 100 }, (_, r) => ({
        id: `${r}`,
        label: `Root ${r}`,
        children: Array.from({ length: 9 }, (_, b) => ({
            id: `${r}-${b}`,
            label: `Branch ${b}`,
            children: Array.from({ length: 10 }, (_, l) => ({
                id: `${r}-${b}-${l}`,
                label: `Leaf ${l}`,
            })),
        })),
    }))
