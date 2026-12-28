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
    isUpdated?: boolean
    isNew?: boolean
    isRefactored?: boolean
    hideSidebar?: boolean
}

/** Whether a page documents a component, by the folder of its file. */
export const isComponentPage = ({ githubPath }: Pick<Route, 'githubPath'>) =>
    !!githubPath?.startsWith('pages/components/')

export default routes as Record<string, Route>
