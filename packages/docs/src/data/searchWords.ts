/**
 * Other names for what a page is about, for readers who know it from another library. Add one when
 * somebody looks for a word that the title and the headings of the page don't have.
 */
const searchWords: Record<string, string[]> = {
    'documentation/autocomplete': ['combobox', 'typeahead'],
    'documentation/breadcrumb': ['trail'],
    'documentation/change-the-look': ['theme', 'colors', 'branding'],
    'documentation/collapse': ['accordion'],
    'documentation/colorpicker': ['colour'],
    'documentation/css-adapters': ['bootstrap', 'without bulma', 'headless', 'unstyled'],
    'documentation/datepicker': ['calendar', 'disable days', 'disable weekends'],
    'documentation/dialog': ['alert', 'confirm', 'prompt'],
    'documentation/field': ['form'],
    'documentation/icon-sources': [
        'svg icons',
        'own icons',
        'lucide',
        'heroicons',
        'phosphor',
        'tabler',
    ],
    'documentation/image': ['avatar', 'picture'],
    'documentation/languages': ['translations', 'i18n', 'locale'],
    'documentation/loading': ['spinner', 'loader'],
    'documentation/message': ['alert', 'banner'],
    'documentation/modal': ['popup', 'lightbox'],
    'documentation/navbar': ['hamburger menu', 'topbar', 'header'],
    'documentation/numberinput': ['stepper', 'counter'],
    'documentation/rate': ['stars', 'rating'],
    'documentation/right-to-left': ['rtl', 'hebrew'],
    'documentation/sass': ['smaller css', 'less css'],
    'documentation/select': ['dropdown', 'listbox'],
    'documentation/sidebar': ['drawer', 'offcanvas'],
    'documentation/skeleton': ['placeholder'],
    'documentation/start': ['install', 'setup'],
    'documentation/steps': ['wizard', 'stepper'],
    'documentation/switch': ['toggle'],
    'documentation/table': ['data grid', 'filter', 'server side'],
    'documentation/taginput': ['chips', 'multiselect'],
    'documentation/theme-switching': ['dark mode', 'light mode', 'ssr'],
    'documentation/themeswitcher': ['dark mode', 'light mode'],
    'documentation/toast': ['notification'],
    'documentation/tooltip': ['hint'],
    'documentation/upload': ['file', 'dropzone'],
    'extensions/cleavejs': ['input mask', 'currency', 'phone number', 'credit card'],
}

export default searchWords
