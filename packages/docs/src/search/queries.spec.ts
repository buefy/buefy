import { describe, expect, it } from 'vitest'

import { createSearch } from '@/components/search/searchPages'
import index from './buildIndex'

/**
 * What readers may look for, and the start of every address that answers it. An empty list means
 * that nothing must be found.
 */
type Query = [term: string, ...paths: string[]]

const docs = (term: string, ...paths: string[]): Query => [
    term,
    ...paths.map((path) => `/documentation/${path}`),
]

/** From the research for the search. The later ones were written before anything was tried. */
const plannedQueries: Query[] = [
    docs('datepicker', 'datepicker'),
    docs('date range', 'datepicker#range', 'datepicker#select-a-range'),
    docs('datepciker', 'datepicker'),
    docs('calender', 'datepicker'),
    docs('autocomplet', 'autocomplete'),
    docs('drawer', 'sidebar'),
    docs('accordion', 'collapse'),
    docs('sticky header', 'table#sticky'),
    docs('checkable rows', 'table#checkable'),
    docs('per-page', 'table', 'pagination'),
    docs('page-change', 'table', 'pagination'),
    docs('close modal on escape', 'modal', 'dialog'),
    docs('dark mode', 'theme-switching', 'themeswitcher'),
    docs('file upload', 'upload'),
    docs('--bulma-datepicker-radius', 'datepicker#variables'),
    docs('icon-left', 'button'),
    docs('wizard', 'steps'),
    docs('multi select', 'taginput', 'select', 'datepicker#select-multiple', 'dropdown'),
    docs('v-model:page', 'table', 'pagination'),
    docs('install', 'start'),
    [...docs('validation', 'field', 'input'), '/extensions/veevalidate'],
    docs('c++ ('),
    docs('spinner', 'loading'),
    docs('dropzone', 'upload'),
    docs('notifcation', 'notification'),
    docs('nested menu', 'menu', 'dropdown'),
    docs('time picker', 'timepicker'),
    docs('24 hour clock', 'clockpicker', 'timepicker'),
    docs('password', 'input'),
    docs('sort by multiple columns', 'table'),
    docs('open modal from code', 'modal'),
    docs('draggable rows', 'table#dragg', 'table#api'),
    docs('trap-focus', 'modal', 'sidebar', 'dropdown', 'datepicker'),
    docs('colour picker', 'colorpicker'),
    docs('infinite scroll', 'autocomplete'),
    docs('nuxt', 'start', 'theme-switching'),
    docs('change primary color', 'change-the-look', 'css-variables', 'sass'),
]

/** Written down before the search existed. It found 8 of them at the first try. */
const freshQueries: Query[] = [
    docs('disable weekends', 'datepicker'),
    docs('row click event', 'table'),
    docs('tree view', 'tree'),
    docs('pagination size', 'pagination'),
    docs('carousel autoplay', 'carousel'),
    docs('confirm delete', 'dialog'),
    docs('remove tag', 'tag', 'taginput'),
    docs('empty table', 'table'),
    docs('programmatic toast', 'toast'),
    docs('seconds', 'timepicker', 'clockpicker', 'datetimepicker'),
    docs('icon pack', 'icon', 'constructor-options'),
    docs('hamburger menu', 'navbar'),
    [...docs('currency input', 'input', 'numberinput'), '/extensions/cleavejs'],
    docs('modal full screen', 'modal'),
    docs('upgrade from vue 2', 'migration'),
    docs('custom sass colors', 'sass', 'change-the-look'),
    docs('toolip', 'tooltip'),
]

/** Written before the matching was improved, and tried afterwards. It found 12 of them. */
const secondQueries: Query[] = [
    docs('fixed navbar', 'navbar'),
    docs('disabled days', 'datepicker'),
    docs('password strength', 'input'),
    docs('tag autocomplete', 'taginput'),
    docs('row details', 'table'),
    docs('vertical tabs', 'tabs'),
    docs('close button aria label', 'modal', 'notification', 'message', 'dialog'),
    docs('notification position', 'notification'),
    docs('avatar', 'image'),
    [...docs('form validation', 'field', 'input'), '/extensions/veevalidate'],
    docs('upload multiple files', 'upload'),
    docs('cdn', 'start'),
    docs('custom header table', 'table'),
    docs('border radius button', 'button', 'css-variables'),
    docs('nuxt 3', 'start', 'theme-switching'),
]

const search = createSearch(index)
const isAnswer = (path: string, wanted: string) =>
    path.startsWith(wanted) && (wanted.includes('#') || !/^\w/.test(path.slice(wanted.length)))
/** A term counts if one of the first three results is right. */
const missesOf = (queries: Query[]) =>
    queries.flatMap(([term, ...wanted]) => {
        const results = search(term)
        if (!wanted.length) return results.length ? [term] : []
        const isFound = results
            .slice(0, 3)
            .some(({ path }) => wanted.some((start) => isAnswer(path, start)))
        return isFound ? [] : [term]
    })

describe('what readers look for', () => {
    // Not every single one, because a new page can move a result. The message lists the others.
    it.each([
        ['planned', plannedQueries, 2],
        ['fresh', freshQueries, 3],
        ['second', secondQueries, 3],
    ])('finds nearly all of the %s ones', (_, queries, allowed) => {
        const misses = missesOf(queries)
        expect(misses.length, `Not found: ${misses.join(', ')}`).toBeLessThanOrEqual(allowed)
    })

    it.each([
        ['date range', '/documentation/datepicker#select-a-range-of-dates'],
        ['sticky-header', '/documentation/table#api-table-prop-sticky-header'],
        ['page-change', '/documentation/table#api-table-event-page-change'],
        ['datepciker', '/documentation/datepicker'],
        ['table', '/documentation/table'],
        ['tab', '/documentation/tabs'],
        ['lucide', '/documentation/icon-sources'],
        ['i18n', '/documentation/languages'],
        ['rtl', '/documentation/right-to-left'],
        ['smaller css', '/documentation/sass'],
        ['tailwind', '/documentation/tailwind'],
        // Names with an inner capital, as most people type them
        ['typescript', '/documentation/start#typescript'],
        ['min-date', '/documentation/datepicker#api-datepicker-prop-min-date'],
        ['sortable', '/documentation/table#api-table-column-prop-sortable'],
        // The pages of the site itself
        ['changelog', '/changelog'],
        ['release notes', '/changelog'],
        ['releases', '/changelog'],
        ['versions', '/changelog'],
        ['what is new', '/changelog'],
        ['upgrade', '/documentation/migration'],
        ['upgrade guide', '/documentation/migration'],
        ['support', '/support'],
        ['discord', '/support'],
        ['contribute', '/contribute'],
        ['sponsor', '/sponsors'],
        ['donate', '/sponsors'],
        ['enterprise', '/enterprise'],
        ['expo', '/expo'],
        ['privacy', '/privacy'],
        ['startloading', '/documentation/dialog#api-dialog-method-startLoading'],
    ])('opens the best place for %s', (term, path) => {
        expect(search(term)[0].path).toBe(path)
    })
})
