import { RUNTIME_FILES, RUNTIME_FOLDER } from './runtimeFiles'
import frameCode from './previewFrame.js?raw'

/**
 * What the iframe of the preview may do. Never add `allow-same-origin`: with it the reader's
 * code, or that of a link somebody sent, could read the storage of this site and change the
 * page. `allow-forms` is here for the `submit` event. The policy below blocks the sending.
 */
export const PREVIEW_SANDBOX = 'allow-scripts allow-forms'

/** The mock API, which examples in the docs call with its full address. */
const PUBLIC_SITE = 'https://buefy.org'

const escapeAttribute = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/**
 * The page in the iframe of the preview, as text for `srcdoc`.
 *
 * @remarks
 * There is no file for it on purpose. A file could be opened without the sandbox, and would then
 * run the code with the rights of this site.
 *
 * @param siteUrl - Full address of the docs, with the folder of their version and a final slash.
 */
export function previewDocument(siteUrl: string): string {
    const { origin } = new URL(siteUrl)
    const runtime = new URL(`${RUNTIME_FOLDER}/`, siteUrl).href
    const file = (name: keyof typeof RUNTIME_FILES) => runtime + RUNTIME_FILES[name]
    const files = `${origin}/ ${PUBLIC_SITE}/ data: blob:`
    // Inline code is allowed, because this page only exists to run code. The policy limits
    // what the code can reach: nothing but files of this site.
    const policy = [
        "default-src 'none'",
        `script-src 'unsafe-inline' blob: ${runtime}`,
        // A worker could keep the processor busy, and nothing would stop it
        "worker-src 'none'",
        `style-src 'unsafe-inline' ${runtime}`,
        `font-src data: ${runtime}`,
        `img-src ${files}`,
        `media-src ${files}`,
        `connect-src ${origin}/api/ ${PUBLIC_SITE}/api/`,
        "form-action 'none'",
        "base-uri 'none'",
    ].join('; ')
    const importMap = JSON.stringify({ imports: { vue: file('vue'), buefy: file('buefy') } })

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(policy)}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Preview</title>
<link rel="stylesheet" href="${escapeAttribute(file('buefyCss'))}">
<link rel="stylesheet" href="${escapeAttribute(file('iconsCss'))}">
<link rel="modulepreload" href="${escapeAttribute(file('vue'))}">
<link rel="modulepreload" href="${escapeAttribute(file('buefy'))}">
<style id="preview-style"></style>
<script type="importmap">${importMap.replace(/</g, '\\u003c')}</script>
<script type="module">${frameCode}</script>
</head>
<body></body>
</html>`
}
