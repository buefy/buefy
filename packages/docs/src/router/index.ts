import { nextTick } from 'vue'
import type { App } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import type { RouteComponent, RouteLocationNormalizedLoaded, RouteMeta, Router } from 'vue-router'
import { finishParts } from '@/composables/useTurn'
import { afterEachGlobal, focusTitle, onErrorGlobal } from './guards'
import routes from '@/data/routes'
import type { Route } from '@/data/routes'
import { CODE_HASH } from '@/learn/codeHash'
import { findPlace, keepPlace, untilLongEnough, untilSteady } from '@/utils/focus'

declare module 'vue-router' {
    interface RouteMeta extends Route {
        /** The page puts the focus on its title itself. */
        focusesTitle?: boolean
    }
}

declare module 'vue' {
    interface ComponentCustomProperties {
        $route: RouteLocationNormalizedLoaded
        $router: Router
    }
}

export function createDocsRouter(vueApp: App) {
    function route(path: string, component: () => Promise<RouteComponent>) {
        return {
            path,
            name: path,
            meta: routes[path] as RouteMeta,
            // `component` is now a function to import the component; e.g.,
            // () => import('@/pages/Home.vue')
            //
            // due to Vite's limitation on dynamic import:
            // https://vitejs.dev/guide/features.html#dynamic-import
            component,
        }
    }

    // Templates
    const Documentation = () => import('@/templates/Documentation.vue')
    const Learn = () => import('@/templates/Learn.vue')
    const NotFound = () => import('@/pages/404.vue')

    const router: Router = createRouter({
        history: createWebHistory(import.meta.env.BASE_URL),
        linkActiveClass: 'is-active',
        routes: [
            route('/', () => import('@/pages/Home.vue')),
            {
                path: '/',
                component: Documentation,
                children: [
                    // Documentation
                    route('documentation', () => import('@/pages/Documentation.vue')),
                    route('documentation/start', () => import('@/pages/installation/Start.vue')),
                    route(
                        'documentation/migration',
                        () => import('@/pages/installation/Migration.vue'),
                    ),
                    route(
                        'documentation/deprecations',
                        () => import('@/pages/installation/Deprecations.vue'),
                    ),
                    route(
                        'documentation/better-defaults',
                        () => import('@/pages/installation/BetterDefaults.vue'),
                    ),
                    route(
                        'documentation/change-the-look',
                        () => import('@/pages/installation/ChangeLook.vue'),
                    ),
                    route('documentation/sass', () => import('@/pages/installation/Sass.vue')),
                    route(
                        'documentation/css-variables',
                        () => import('@/pages/installation/CssVariables.vue'),
                    ),
                    route(
                        'documentation/tailwind',
                        () => import('@/pages/installation/Tailwind.vue'),
                    ),
                    route(
                        'documentation/theme-switching',
                        () => import('@/pages/installation/ThemeSwitching.vue'),
                    ),
                    route(
                        'documentation/css-adapters',
                        () => import('@/pages/installation/CssAdapters.vue'),
                    ),
                    route(
                        'documentation/icon-sources',
                        () => import('@/pages/installation/IconSources.vue'),
                    ),
                    route(
                        'documentation/typography',
                        () => import('@/pages/installation/Typography.vue'),
                    ),
                    route(
                        'documentation/languages',
                        () => import('@/pages/installation/Languages.vue'),
                    ),
                    route(
                        'documentation/right-to-left',
                        () => import('@/pages/installation/RightToLeft.vue'),
                    ),
                    route(
                        'documentation/ai-skill',
                        () => import('@/pages/installation/AiSkill.vue'),
                    ),
                    route(
                        'documentation/buefy-mcp',
                        () => import('@/pages/installation/BuefyMcp.vue'),
                    ),
                    route(
                        'documentation/constructor-options',
                        () => import('@/pages/installation/ConstructorOptions.vue'),
                    ),
                    route('documentation/layout', () => import('@/pages/Layout.vue')),
                    route('documentation/icon', () => import('@/pages/components/icon/Icon.vue')),
                    route(
                        'documentation/dropdown',
                        () => import('@/pages/components/dropdown/Dropdown.vue'),
                    ),
                    route(
                        'documentation/tooltip',
                        () => import('@/pages/components/tooltip/Tooltip.vue'),
                    ),
                    route(
                        'documentation/modal',
                        () => import('@/pages/components/modal/Modal.vue'),
                    ),
                    route('documentation/tabs', () => import('@/pages/components/tabs/Tabs.vue')),
                    route(
                        'documentation/collapse',
                        () => import('@/pages/components/collapse/Collapse.vue'),
                    ),
                    route('documentation/tag', () => import('@/pages/components/tag/Tag.vue')),
                    route(
                        'documentation/badge',
                        () => import('@/pages/components/badge/Badge.vue'),
                    ),
                    route(
                        'documentation/dialog',
                        () => import('@/pages/components/dialog/Dialog.vue'),
                    ),
                    route(
                        'documentation/toast',
                        () => import('@/pages/components/toast/Toast.vue'),
                    ),
                    route(
                        'documentation/snackbar',
                        () => import('@/pages/components/snackbar/Snackbar.vue'),
                    ),
                    route(
                        'documentation/navbar',
                        () => import('@/pages/components/navbar/Navbar.vue'),
                    ),
                    route(
                        'documentation/notification',
                        () => import('@/pages/components/notification/Notification.vue'),
                    ),
                    route(
                        'documentation/message',
                        () => import('@/pages/components/message/Message.vue'),
                    ),
                    route(
                        'documentation/loading',
                        () => import('@/pages/components/loading/Loading.vue'),
                    ),
                    route(
                        'documentation/field',
                        () => import('@/pages/components/field/Field.vue'),
                    ),
                    route(
                        'documentation/input',
                        () => import('@/pages/components/input/Input.vue'),
                    ),
                    route(
                        'documentation/otpinput',
                        () => import('@/pages/components/otpinput/Otpinput.vue'),
                    ),
                    route(
                        'documentation/select',
                        () => import('@/pages/components/select/Select.vue'),
                    ),
                    route(
                        'documentation/autocomplete',
                        () => import('@/pages/components/autocomplete/Autocomplete.vue'),
                    ),
                    route(
                        'documentation/checkbox',
                        () => import('@/pages/components/checkbox/Checkbox.vue'),
                    ),
                    route(
                        'documentation/radio',
                        () => import('@/pages/components/radio/Radio.vue'),
                    ),
                    route(
                        'documentation/switch',
                        () => import('@/pages/components/switch/Switch.vue'),
                    ),
                    route(
                        'documentation/datepicker',
                        () => import('@/pages/components/datepicker/Datepicker.vue'),
                    ),
                    route(
                        'documentation/timepicker',
                        () => import('@/pages/components/timepicker/Timepicker.vue'),
                    ),
                    route(
                        'documentation/clockpicker',
                        () => import('@/pages/components/clockpicker/Clockpicker.vue'),
                    ),
                    route(
                        'documentation/taginput',
                        () => import('@/pages/components/taginput/Taginput.vue'),
                    ),
                    route(
                        'documentation/themeswitcher',
                        () => import('@/pages/components/themeswitcher/ThemeSwitcher.vue'),
                    ),
                    route(
                        'documentation/upload',
                        () => import('@/pages/components/upload/Upload.vue'),
                    ),
                    route(
                        'documentation/table',
                        () => import('@/pages/components/table/Table.vue'),
                    ),
                    route(
                        'documentation/pagination',
                        () => import('@/pages/components/pagination/Pagination.vue'),
                    ),
                    route(
                        'documentation/breadcrumb',
                        () => import('@/pages/components/breadcrumb/Breadcrumb.vue'),
                    ),
                    route(
                        'documentation/button',
                        () => import('@/pages/components/button/Button.vue'),
                    ),
                    route(
                        'documentation/numberinput',
                        () => import('@/pages/components/numberinput/Numberinput.vue'),
                    ),
                    route(
                        'documentation/steps',
                        () => import('@/pages/components/steps/Steps.vue'),
                    ),
                    route('documentation/menu', () => import('@/pages/components/menu/Menu.vue')),
                    route(
                        'documentation/slider',
                        () => import('@/pages/components/slider/Slider.vue'),
                    ),
                    route(
                        'documentation/progress',
                        () => import('@/pages/components/progress/Progress.vue'),
                    ),
                    route(
                        'documentation/carousel',
                        () => import('@/pages/components/carousel/Carousel.vue'),
                    ),
                    route('documentation/rate', () => import('@/pages/components/rate/Rate.vue')),
                    route(
                        'documentation/datetimepicker',
                        () => import('@/pages/components/datetimepicker/Datetimepicker.vue'),
                    ),
                    route(
                        'documentation/sidebar',
                        () => import('@/pages/components/sidebar/Sidebar.vue'),
                    ),
                    route(
                        'documentation/skeleton',
                        () => import('@/pages/components/skeleton/Skeleton.vue'),
                    ),
                    route(
                        'documentation/image',
                        () => import('@/pages/components/image/Image.vue'),
                    ),
                    route(
                        'documentation/colorpicker',
                        () => import('@/pages/components/colorpicker/Colorpicker.vue'),
                    ),
                    route('documentation/tree', () => import('@/pages/components/tree/Tree.vue')),
                    // Extensions
                    route('extensions', () => import('@/pages/Extensions.vue')),
                    route(
                        'extensions/cleavejs',
                        () => import('@/pages/extensions/cleavejs/Cleavejs.vue'),
                    ),
                    route(
                        'extensions/sortablejs',
                        () => import('@/pages/extensions/sortablejs/Sortablejs.vue'),
                    ),
                    route(
                        'extensions/veevalidate',
                        () => import('@/pages/extensions/veevalidate/VeeValidate.vue'),
                    ),
                    route(
                        'extensions/breakpoints',
                        () => import('@/pages/extensions/breakpoints/Breakpoints.vue'),
                    ),
                    // Expo
                    route('expo', () => import('@/pages/Expo.vue')),
                    // Standalone pages
                    route('changelog', () => import('@/pages/Changelog.vue')),
                    route('privacy', () => import('@/pages/Privacy.vue')),
                    route('enterprise', () => import('@/pages/Enterprise.vue')),
                    route('contribute', () => import('@/pages/Contribute.vue')),
                    route('sponsors', () => import('@/pages/Sponsors.vue')),
                    route('support', () => import('@/pages/Support.vue')),
                ],
            },
            {
                path: '/',
                component: Learn,
                children: [
                    route('learn', () => import('@/pages/learn/LearnHome.vue')),
                    route('learn/certificate', () => import('@/pages/learn/LearnCertificate.vue')),
                    // From the list of pages, because `learn.json` would load on every page
                    ...Object.keys(routes)
                        .filter((key) => /^learn\/.+\//.test(key))
                        .map((key) => {
                            const lesson = route(key, () => import('@/pages/learn/LessonPage.vue'))
                            return { ...lesson, meta: { ...lesson.meta, focusesTitle: true } }
                        }),
                    route('playground', () => import('@/pages/Playground.vue')),
                ],
            },
            // The page's address before the component was renamed
            {
                path: '/documentation/themeswitch',
                redirect: '/documentation/themeswitcher',
            },
            // The page about vue-breakpoint-mixin, which a composable replaced
            {
                path: '/extensions/vuebreakpointmixin',
                redirect: '/extensions/breakpoints',
            },
            // Global redirect
            // { path: '*', redirect: '404' }
            // 404 page
            {
                path: '/:pathMatch(.*)*',
                name: 'notfound',
                meta: routes.notfound as RouteMeta,
                component: NotFound,
            },
        ],
        async scrollBehavior(to, from, saved) {
            // The hash of the Playground is code, not a place on the page
            const hasPlace = to.hash !== '' && !to.hash.startsWith(CODE_HASH)
            if (hasPlace || saved?.top) {
                // Parts that aren't there yet would push the place down, or the page is too short
                finishParts()
                await nextTick()
            }
            // Before the rest of the waiting, so that a reader who scrolls meanwhile is left alone
            const { scrollY } = window
            const el = await findPlace(to.hash)
            if (!el && !saved) return
            // Not on the same page, which would show its top for a moment
            if (el && to.path !== from.path) await untilSteady(el)
            // Back or Forward. Only now, because a link to a row also opens its tab.
            const isFree = !saved || (await untilLongEnough(saved.top, scrollY))
            // Another link was faster
            if (router.currentRoute.value.fullPath !== to.fullPath) return
            if (saved) return isFree && saved
            if (!el) return
            void keepPlace(el)
            // Below a bar at the top of the window. The router doesn't know of these two.
            const { scrollPaddingTop } = getComputedStyle(document.documentElement)
            const { scrollMarginTop } = getComputedStyle(el)
            return {
                el,
                top: (parseFloat(scrollPaddingTop) || 0) + (parseFloat(scrollMarginTop) || 0),
            }
        },
    })

    router.afterEach(afterEachGlobal.bind(null, vueApp))
    router.afterEach(focusTitle)
    router.onError(onErrorGlobal)

    return router
}
