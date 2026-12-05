import { shallowRef } from 'vue'
import type { ShallowRef } from 'vue'

// Removes HTML tags from a string, for plain-text contexts like meta tags or search results.
//
// Repeats until nothing changes so that fragments such as `<scr<b>ipt>` cannot
// reassemble into a tag after a single pass.
export function stripHtmlTags(html: string): string {
    let previous
    do {
        previous = html
        html = html.replace(/<[^>]*>/g, '')
    } while (html !== previous)
    return html
}

export function preformat(text?: string): string | undefined {
    if (!text) return

    // Remove first blank line
    text = text.replace(/^\s*[\r\n]/g, '')

    // Find how many whitespaces before the first character of the first line
    // @ts-expect-error - the pattern should always match
    const whitespaces = /^[ \t]*./.exec(text).toString().slice(0, -1)

    // Replace first occurrance of whitespace on each line
    const newText: string[] = []
    text.split(/\r\n|\r|\n/).forEach((line) => {
        newText.push(line.replace(whitespaces, ''))
    })
    return newText.join('\r\n')
}

// Wraps all the fields of a given object with `shallowRef`.
//
// This is useful when you want to wrap Example components with `shallowRef`.
export function shallowFields<T >(
    fields: { [K in keyof T]: T[K] }
): { [K in keyof T]: ShallowRef<T[K]> } {
    const shallow = {} as { [K in keyof T]: ShallowRef<T[K]> }
    for (const key in fields) {
        shallow[key] = shallowRef(fields[key])
    }
    return shallow
}
