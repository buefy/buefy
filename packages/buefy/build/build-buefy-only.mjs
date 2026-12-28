// Makes the stylesheet for apps that load Bulma themselves, from the finished standalone one.
//
// It is not a Sass file of its own, because Buefy's Sass files need the ones of Bulma. Loading
// them in another way would change the order of the rules in the other stylesheets (#4654).
//
// Usage: node build/build-buefy-only.mjs <standalone.css> <output.css>
import * as fs from 'node:fs'
import { compileBulmaParts, stripBulma } from './strip-bulma.mjs'

const [input, output] = process.argv.slice(2)
if (!input || !output) {
    console.error('Usage: node build/build-buefy-only.mjs <standalone.css> <output.css>')
    process.exit(1)
}

fs.writeFileSync(output, stripBulma(fs.readFileSync(input, 'utf-8'), compileBulmaParts()))
