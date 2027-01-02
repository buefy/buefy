import * as fs from 'node:fs'
import * as path from 'node:path'
import { gzipSync } from 'node:zlib'

import type { BundleSizes } from '@/data/bundleSizes'

/** Like `gzip -9`, in units of 1000 bytes, as npm and browsers count. */
function sizeOf(file: string) {
    if (!fs.existsSync(file)) {
        throw new Error(
            `The docs show the size of ${file}, which doesn't exist. Build the library first: npm -w buefy run build`,
        )
    }
    return `${Math.round(gzipSync(fs.readFileSync(file), { level: 9 }).length / 1000)} KB`
}

/**
 * Measures the files that `npm run build` made in the library, so that no page has an old number.
 * Runs in Node, in the build of the docs.
 *
 * @param packages - Folder with all packages of the repository.
 */
export function measureBundle(packages: string): BundleSizes {
    const dist = path.join(packages, 'buefy/dist')
    return {
        script: sizeOf(path.join(dist, 'buefy.min.js')),
        styles: sizeOf(path.join(dist, 'css/buefy.min.css')),
        stylesOnly: sizeOf(path.join(dist, 'css/versions/buefy-only.min.css')),
        stylesForTailwind: sizeOf(
            path.join(dist, 'css/versions/buefy-no-reset-no-spacing.min.css'),
        ),
        bulma: sizeOf(path.join(packages, '../node_modules/bulma/css/bulma.min.css')),
    }
}
