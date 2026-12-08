// Minifies a CSS file with clean-css, using the same options as `cleancss -o <output> <input>`.
//
// Usage: node build/minify-css.mjs <input.css> <output.css>
import * as fs from 'node:fs'
import CleanCSS from 'clean-css'

const [input, output] = process.argv.slice(2)
if (!input || !output) {
    console.error('Usage: node build/minify-css.mjs <input.css> <output.css>')
    process.exit(1)
}

const result = new CleanCSS({
    inline: ['local'],
    level: 1,
    rebase: false,
}).minify([input])

for (const warning of result.warnings) console.warn(`WARNING: ${warning}`)
if (result.errors.length > 0) {
    for (const error of result.errors) console.error(`ERROR: ${error}`)
    process.exit(1)
}

fs.writeFileSync(output, result.styles)
