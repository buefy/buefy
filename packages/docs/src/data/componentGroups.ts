import menu from './menu'
import type { PageTree } from './menu'
import routes from './routes'
import type { Route } from './routes'

export interface ComponentGroup {
    label: string
    components: Route[]
}

const isComponent = (route: Route) => !!route.githubPath?.startsWith('pages/components/')

/** Pages of a group and of the groups inside it, in the order of the sidebar. */
function pagesOf({ pages }: PageTree): Route[] {
    return pages.flatMap((page) => (typeof page === 'string' ? routes[page] : pagesOf(page)))
}

/**
 * All components in the groups of the sidebar. Taken from `menu.json`, so that a component
 * that is added to the sidebar is in this list too. Groups without a component, such as
 * "Getting Started", are left out.
 */
const componentGroups: ComponentGroup[] = menu.documentation
    .map((group) => ({ label: group.category, components: pagesOf(group).filter(isComponent) }))
    .filter(({ components }) => components.length)

export default componentGroups
