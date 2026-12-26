import type { Plugin } from 'vite'

import { fetchImage, loadSupporters, PUBLISHED_FILE } from './load'
import type { Supporter } from './types'

const ID = 'virtual:supporters'
const RESOLVED_ID = `\0${ID}`

/**
 * Provides `virtual:supporters` with data read at build time, so that visitors'
 * browsers never contact Open Collective.
 */
export function supportersPlugin(): Plugin {
    let isBuild = false
    return {
        name: 'supporters',
        configResolved(config) {
            isBuild = config.command === 'build'
        },
        resolveId(id) {
            if (id === ID) return RESOLVED_ID
        },
        async load(id) {
            if (id !== RESOLVED_ID) return
            const warn = (message: string) => this.warn(message)
            const data = await loadSupporters(warn)
            if (!data) return 'export default null'

            // Returns JavaScript source, because Rollup only knows the final
            // image paths at the end of the build. Development shows initials.
            const toSource = async ({ name, url, image }: Supporter) => {
                const file = isBuild ? await fetchImage(image, warn) : null
                const imageSource = file
                    ? `import.meta.ROLLUP_FILE_URL_${this.emitFile({
                          type: 'asset',
                          name: `supporter.${file.extension}`,
                          source: file.source,
                      })}`
                    : 'null'
                return `{ name: ${JSON.stringify(name)}, url: ${JSON.stringify(url)}, image: ${imageSource} }`
            }
            const toListSource = async (list: Supporter[]) =>
                `[${(await Promise.all(list.map(toSource))).join(', ')}]`

            if (isBuild) {
                // the next build falls back to this copy if Open Collective is down
                this.emitFile({
                    type: 'asset',
                    fileName: PUBLISHED_FILE,
                    source: JSON.stringify(data),
                })
            }
            return `export default {
                fetchedAt: ${JSON.stringify(data.fetchedAt)},
                minimums: ${JSON.stringify(data.minimums)},
                sponsors: ${await toListSource(data.sponsors)},
                backers: ${await toListSource(data.backers)},
                oneTime: ${await toListSource(data.oneTime)},
            }`
        },
    }
}
