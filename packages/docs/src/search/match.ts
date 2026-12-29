/** One thing that can be found. */
export interface Entry<Item> {
    item: Item
    /** What has to match. */
    text: string
    /** The title of its page. A word of the term may be in here instead, for "table sort". */
    context: string
    /**
     * Entries with the same one are on the same page. A word may be anywhere on it, for "checkable
     * rows": the section is called "Checkable", and only a prop has the word "rows".
     */
    page: string
    /** A name in code. It wins if the term looks like code. */
    isCode?: boolean
    /** How much a match counts. */
    weight: number
}

const STOP_WORDS = new Set(
    'a an and are can do does for from how i in is it my of on or the to with'.split(' '),
)

/** The letters and digits only, so that `sticky-header` equals "Sticky header". */
const flat = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

const INNER_CAPITAL = /(\p{Ll})(\p{Lu})/gu

/**
 * Cuts a text into words without their endings. `+` and `#` belong to a word, because "c++" isn't
 * the letter C.
 */
function wordsOf(text: string) {
    const parts = text
        .replace(INNER_CAPITAL, '$1 $2')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .match(/[\p{L}\p{N}]+[+#]*/gu)
    return (parts ?? []).map((word) =>
        word.length > 6
            ? word.replace(/(ing|s)$/, '')
            : word.length > 4
              ? word.replace(/s$/, '')
              : word,
    )
}

/** The names with an inner capital as one word each, because readers also type `typescript`. */
const namesOf = (text: string) =>
    (text.match(/[\p{L}\p{N}]+/gu) ?? [])
        .filter((name) => name.search(INNER_CAPITAL) >= 0)
        .flatMap((name) => wordsOf(name.toLowerCase()))

/** Whether a word is another one with a typing mistake: a wrong, missing, extra or swapped letter. */
function isNear(a: string, b: string) {
    const limit = a.length < 5 ? 0 : a.length < 8 ? 1 : 2
    if (!limit || Math.abs(a.length - b.length) > limit) return false
    let before: number[] = []
    let last = Array.from({ length: b.length + 1 }, (_, index) => index)
    for (let i = 1; i <= a.length; i++) {
        const row = [i]
        for (let j = 1; j <= b.length; j++) {
            const isSame = a[i - 1] === b[j - 1]
            row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (isSame ? 0 : 1))
            const isSwapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
            if (isSwapped) row[j] = Math.min(row[j], before[j - 2] + 1)
        }
        before = last
        last = row
    }
    return last[b.length] <= limit
}

function likeness(word: string, other: string) {
    if (word === other) return 1
    if (other.startsWith(word)) return 0.7
    if (word.length > 3 && other.includes(word)) return 0.4
    return isNear(word, other) ? 0.35 : 0
}

/** `sticky-header`, `$radius`, `v-model:page` or `closeModal`, and not a phrase. */
const looksLikeCode = (term: string) => /^\S*(\w-\w|\w:\w|^--|^\$|[a-z][A-Z])\S*$/.test(term.trim())

/** With fewer good results, those that match only a part of the term follow. */
const ENOUGH = 5

/**
 * Prepares a search in the entries, which returns their items with the best first.
 *
 * @remarks
 * Every word of the term should match, and of three or more one may be missing. The term is never
 * used as a regular expression, because readers type `c++` and `(`.
 */
export function createMatcher<Item>(entries: Entry<Item>[]) {
    const pages = new Map<string, Set<string>>()
    const prepared = entries.map(({ text, context, ...entry }) => {
        const own = wordsOf(text)
        const words = [...own, ...namesOf(text)]
        const onPage = pages.get(entry.page) ?? new Set()
        pages.set(entry.page, onPage)
        words.forEach((word) => onPage.add(word))
        return {
            ...entry,
            words,
            length: own.length,
            context: [...wordsOf(context), ...namesOf(context)],
            flat: flat(text),
        }
    })

    return (term: string): Item[] => {
        const all = wordsOf(term)
        const some = all.filter((word) => !STOP_WORDS.has(word))
        const words = some.length ? some : all
        if (!words.length) return []

        // Most words are in many entries
        const known = words.map(() => new Map<string, number>())
        const best = (index: number, others: Iterable<string>) => {
            let most = 0
            for (const other of others) {
                let score = known[index].get(other)
                if (score === undefined) {
                    score = likeness(words[index], other)
                    known[index].set(other, score)
                }
                if (score > most) most = score
            }
            return most
        }
        const onPages = new Map(
            [...pages].map(([page, others]) => [
                page,
                words.map((_, index) => best(index, others)),
            ]),
        )

        const isCode = looksLikeCode(term)
        const whole = flat(term)
        const found: { item: Item; score: number; isGood: boolean }[] = []
        for (const entry of prepared) {
            let sum = 0
            let missing = 0
            let isOwn = false
            words.forEach((_, index) => {
                const inText = best(index, entry.words)
                const inContext = best(index, entry.context) * 0.6
                if (inText && inText >= inContext) isOwn = true
                const most = Math.max(inText, inContext, onPages.get(entry.page)![index] * 0.3)
                if (!most) missing++
                sum += most
            })
            if (!isOwn) continue
            let score = (sum / words.length) * entry.weight
            if (isCode && entry.isCode) score *= 2
            if (entry.flat === whole) score *= 1.6
            // The more other words, the less it is about the term
            else score *= 1 - Math.min(0.3, entry.length * 0.02)
            found.push({ item: entry.item, score, isGood: missing <= (words.length > 2 ? 1 : 0) })
        }
        // The sort is stable, so that equal ones stay in the order of the docs
        found.sort((a, b) => b.score - a.score)
        const good = found.filter(({ isGood }) => isGood)
        const rest = good.length < ENOUGH ? found.filter(({ isGood }) => !isGood) : []
        return [...good, ...rest].map(({ item }) => item)
    }
}
