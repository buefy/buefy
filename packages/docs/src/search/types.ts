/** What a page has besides its title. Short, because it is most of what the search loads. */
export interface IndexedPage {
    /** The text of each heading, with its id if that isn't the slug of the text. */
    headings: (string | [text: string, id: string])[]
    /** Headings without an id. They lead to the page. */
    words: string[]
    /**
     * For each section of the API its title, or `''`, and the names in its tables, in the order of
     * `API_KINDS`. Names have a space between them.
     */
    api?: string[][]
    /** Names of CSS and Sass variables, with a space between them. */
    variables?: string
}

/** By the name of the page in `routes.json`. */
export type SearchIndex = Record<string, IndexedPage>

/** Whether the variables have a section of their own. */
export const hasVariablesView = ({ headings }: IndexedPage) =>
    headings.some((heading) => heading[1] === 'variables-view')
