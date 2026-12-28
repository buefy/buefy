/**
 * The id of a heading, from its text. Links from outside use it, so a change breaks them. The page
 * and the search index both call this and have to agree.
 */
export const slugify = (text: string) =>
    text
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]+/g, '')
        .replace(/--+/g, '-')
        .replace(/^-+|-+$/g, '')
