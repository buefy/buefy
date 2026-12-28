import buefyPackage from '../../../../package.json'
import { chooseRange } from './buefyRange'

/** Set by the build, which asks npm what exists. See vite.config.mjs. */
declare const __BUEFY_RANGE__: string | undefined

/** The Buefy that the projects for StackBlitz install. */
export const INSTALLED_BUEFY =
    typeof __BUEFY_RANGE__ === 'string' ? __BUEFY_RANGE__ : chooseRange(buefyPackage.version, null)
