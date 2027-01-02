/** Sizes of the minified files with gzip, such as `93 KB`. */
export interface BundleSizes {
    /** `buefy.min.js`, which has every component. */
    script: string
    /** `buefy.min.css`, which has Bulma. */
    styles: string
    /** `buefy-only.min.css`, which doesn't. */
    stylesOnly: string
    /** `buefy-no-reset-no-spacing.min.css` */
    stylesForTailwind: string
    /** The stylesheet of Bulma itself. */
    bulma: string
}

/** Set by the build, which measures the files. See vite.config.mjs. */
declare const __BUNDLE_SIZES__: BundleSizes | undefined

/** The development server and the tests don't need a built library, so they have no numbers. */
const UNKNOWN = '? KB'

export default (typeof __BUNDLE_SIZES__ === 'object'
    ? __BUNDLE_SIZES__
    : {
          script: UNKNOWN,
          styles: UNKNOWN,
          stylesOnly: UNKNOWN,
          stylesForTailwind: UNKNOWN,
          bulma: UNKNOWN,
      }) as BundleSizes
