import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import ini from 'highlight.js/lib/languages/ini'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import plaintext from 'highlight.js/lib/languages/plaintext'
import scss from 'highlight.js/lib/languages/scss'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'

// The whole of highlight.js has 193 languages, which every visitor would download. `xml` is
// HTML too, and colors the scripts and styles in it with `javascript` and `css`.
const languages = { bash, css, ini, javascript, json, plaintext, scss, typescript, xml }
for (const [name, language] of Object.entries(languages)) hljs.registerLanguage(name, language)

/**
 * Colors code blocks. Knows only the languages registered here: with any other `lang`, a code
 * block falls back to guessing one of these. Register the languages of new code blocks above.
 */
export default hljs
