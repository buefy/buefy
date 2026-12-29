/** What the search dialog shows. It doesn't know where the results come from. */
export interface SearchResult {
    title: string
    subtitle: string
    /** For the router, such as `/documentation/table`. */
    path: string
}

export interface SearchGroup {
    name: string
    results: SearchResult[]
}

/** Returns the results in the order that they are shown, the best first. Must not throw. */
export type Search = (term: string) => SearchGroup[]

export const wordsOf = (term: string) => term.toLowerCase().split(/\s+/).filter(Boolean)

export interface TextPart {
    text: string
    isMatch: boolean
}

/**
 * Cuts a text into the parts that match a word of the term and those that don't.
 *
 * @remarks
 * Plain comparison, because the term is what somebody types. As a regular expression, `c++`
 * throws while Vue renders, which stops the whole site.
 */
export function markMatches(text: string, term: string): TextPart[] {
    const lower = text.toLowerCase()
    // Rare letters get longer in lower case, and the positions would be wrong
    if (lower.length !== text.length) return [{ text, isMatch: false }]

    const isMarked = new Array<boolean>(text.length).fill(false)
    for (const word of wordsOf(term)) {
        let at = lower.indexOf(word)
        while (at >= 0) {
            isMarked.fill(true, at, at + word.length)
            at = lower.indexOf(word, at + word.length)
        }
    }

    const parts: TextPart[] = []
    for (let start = 0, end = 1; end <= text.length; end++) {
        if (end < text.length && isMarked[end] === isMarked[start]) continue
        parts.push({ text: text.slice(start, end), isMatch: isMarked[start] })
        start = end
    }
    return parts
}
