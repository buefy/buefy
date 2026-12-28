const ICONS: Record<string, string> = {
    vue: 'vuejs',
    ts: 'language-typescript',
    js: 'language-javascript',
    css: 'language-css3',
    json: 'code-json',
}

/** Icon for the language of a file. */
export const iconOf = (path: string) =>
    ICONS[path.slice(path.lastIndexOf('.') + 1)] ?? 'file-outline'
