import buefyPackage from '../../../../package.json'
import routes from './routes.json'

export interface Route {
    title: string
    /** For the browser tab and search engines, where `title` alone says too little. */
    pageTitle?: string
    subtitle: string
    breadTitle?: string
    path: string
    githubPath?: string
    menu?: string
    breadcrumb?: string[]
    /** The minor release that added the page, such as `3.5`. */
    newIn?: string
    /** The last minor release with changes that users of the component should know about. */
    updatedIn?: string
    hideSidebar?: boolean
    /** Keeps the page out of search engines and the sitemap. */
    noindex?: boolean
}

/**
 * The label of a page in the menu. It goes by the version of the docs, so that nobody has to
 * remember to remove it: `new` for three minor releases, and `updated` for one.
 */
export function labelOf(
    { newIn, updatedIn }: Pick<Route, 'newIn' | 'updatedIn'>,
    version = buefyPackage.version,
): 'new' | 'updated' | undefined {
    const [major, minor] = version.split('.').map(Number)
    const age = (release = '') => {
        const [releaseMajor, releaseMinor] = release.split('.').map(Number)
        return releaseMajor === major ? minor - releaseMinor : Infinity
    }
    if (age(newIn) <= 2) return 'new'
    if (age(updatedIn) <= 0) return 'updated'
}

/** Whether a page documents a component, by the folder of its file. */
export const isComponentPage = ({ githubPath }: Pick<Route, 'githubPath'>) =>
    !!githubPath?.startsWith('pages/components/')

export default routes as Record<string, Route>
