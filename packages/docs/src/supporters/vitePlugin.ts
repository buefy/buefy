import type { Plugin } from 'vite'

import { fetchImage, loadSupporters, PUBLISHED_FILE } from './load'
import type { Supporter, Supporters } from './types'

const ID = 'virtual:supporters'
const RESOLVED_ID = `\0${ID}`
/**
 * The same list with the addresses of the images on this site. The pages read it from the
 * root of the site when they load, so docs that were built long ago show today's supporters.
 */
export const LIVE_FILE = 'supporters.live.json'

/**
 * Provides `virtual:supporters` with data read at build time, so that visitors'
 * browsers never contact Open Collective.
 */
export function supportersPlugin(): Plugin {
    let isBuild = false
    let base = '/'
    let published: Supporters | null = null
    /** Rollup's reference to the image file of each supporter that has one. */
    const images = new Map<Supporter, string>()
    return {
        name: 'supporters',
        configResolved(config) {
            isBuild = config.command === 'build'
            base = config.base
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
            const toSource = async (supporter: Supporter) => {
                const { name, url, image } = supporter
                const file = isBuild ? await fetchImage(image, warn) : null
                const reference = file
                    ? this.emitFile({
                          type: 'asset',
                          name: `supporter.${file.extension}`,
                          source: file.source,
                      })
                    : null
                if (reference) images.set(supporter, reference)
                const imageSource = reference ? `import.meta.ROLLUP_FILE_URL_${reference}` : 'null'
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
                published = data
            }
            return `export default {
                fetchedAt: ${JSON.stringify(data.fetchedAt)},
                minimums: ${JSON.stringify(data.minimums)},
                sponsors: ${await toListSource(data.sponsors)},
                backers: ${await toListSource(data.backers)},
                oneTime: ${await toListSource(data.oneTime)},
            }`
        },
        generateBundle() {
            if (!published) return
            const onSite = (list: Supporter[]) =>
                list.map((supporter) => {
                    const reference = images.get(supporter)
                    return {
                        ...supporter,
                        image: reference ? base + this.getFileName(reference) : null,
                    }
                })
            const live: Supporters = {
                ...published,
                sponsors: onSite(published.sponsors),
                backers: onSite(published.backers),
                oneTime: onSite(published.oneTime),
            }
            this.emitFile({ type: 'asset', fileName: LIVE_FILE, source: JSON.stringify(live) })
        },
    }
}
