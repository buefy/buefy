/**
 * Folder of the site with the files that the preview of Learn and the Playground loads. Every
 * build of the docs has its own, so the docs of an old release keep running that release.
 */
export const RUNTIME_FOLDER = 'learn-runtime'

/** Names of the files in {@link RUNTIME_FOLDER}. */
export const RUNTIME_FILES = {
    vue: 'vue.js',
    buefy: 'buefy.js',
    buefyCss: 'buefy.css',
    iconsCss: 'icons.css',
    iconsFont: 'icons.woff2',
    /** Runs in a frame of its own, see `compilerClient.ts`. */
    compiler: 'compiler.js',
} as const
