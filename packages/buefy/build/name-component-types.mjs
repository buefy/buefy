import * as fs from 'node:fs'
import * as path from 'node:path'

// `vue-tsc` calls the type of every component `__VLS_export`, and `api-extractor`
// tells them apart with numbers. A new component would then change most of the
// numbers, and with them the order of `etc/buefy.api.md`. This names each type
// after its file instead, such as `__VLS_Table`.
const root = './temp-dts'
const names = new Set()
for (const file of fs.readdirSync(root, { recursive: true })) {
    if (!file.endsWith('.vue.d.ts')) continue
    const name = `__VLS_${path.basename(file, '.vue.d.ts')}`
    if (names.has(name)) throw new Error(`Two components are called ${name}`)
    names.add(name)
    const filePath = path.join(root, file)
    const contents = fs.readFileSync(filePath, 'utf-8')
    fs.writeFileSync(filePath, contents.replace(/\b__VLS_export\b/g, name))
}
if (names.size === 0) throw new Error(`No component types in ${root}`)
