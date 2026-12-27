import * as fs from 'node:fs'
import { markDeprecated } from './mark-deprecated.mjs'

const dtsPaths = [
    './dist/buefy.d.ts',
    {
        path: './temp-dts/utils/vue-augmentation.d.ts',
        transform: (contents) => {
            // excludes lines starting with "import"
            return contents
                .split('\n')
                .filter((line) => line.match(/^\s*import\W/) == null)
                .join('\n')
        },
    },
]
const result = dtsPaths
    .map((dtsPath) => {
        const { path, transform } =
            typeof dtsPath === 'string' ? { path: dtsPath, transform: (x) => x } : dtsPath
        return transform(fs.readFileSync(path, 'utf-8'))
    })
    .join('\n')
fs.writeFileSync('./dist/buefy.d.ts', markDeprecated(result))

// `etc/buefy.api.md` lacks the type of `$buefy` for the same reason. A copy next
// to it shows changes to that type too.
fs.copyFileSync('./temp-dts/utils/vue-augmentation.d.ts', './etc/vue-augmentation.d.ts')
