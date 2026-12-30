/** The Sass files that a component needs, for the table on the Sass page. */
export interface SassPart {
    component: string
    /** Files in `bulma/sass/` */
    bulma?: string[]
    /** Files in `buefy/src/scss/components/` */
    buefy?: string[]
    /** Components whose files it needs too, because it shows them */
    needs?: string[]
}

export const sassParts: SassPart[] = [
    { component: 'Autocomplete', buefy: ['autocomplete'], needs: ['Dropdown', 'Input'] },
    { component: 'Badge', bulma: ['elements/tag'], buefy: ['badge'] },
    { component: 'Breadcrumb', bulma: ['components/breadcrumb'], buefy: ['breadcrumb'] },
    { component: 'Button', bulma: ['elements/button'], buefy: ['button'] },
    {
        component: 'Carousel',
        bulma: ['elements/progress', 'elements/tag'],
        buefy: ['carousel'],
        needs: ['Image'],
    },
    {
        component: 'Checkbox',
        bulma: ['form/checkbox-radio'],
        buefy: ['checkbox'],
        needs: ['Button', 'Field'],
    },
    {
        component: 'Clockpicker',
        bulma: ['components/card'],
        buefy: ['clockpicker'],
        needs: ['Dropdown', 'Input'],
    },
    { component: 'Collapse', buefy: ['collapse'] },
    {
        component: 'Colorpicker',
        buefy: ['colorpicker'],
        needs: ['Button', 'Dropdown', 'Input', 'Tooltip'],
    },
    {
        component: 'Datepicker',
        buefy: ['datepicker'],
        needs: ['Dropdown', 'Input', 'Pagination', 'Select'],
    },
    {
        component: 'Datetimepicker',
        bulma: ['layout/level'],
        needs: ['Datepicker', 'Timepicker'],
    },
    {
        component: 'Dialog',
        bulma: ['layout/media'],
        buefy: ['dialog'],
        needs: ['Button', 'Input', 'Modal'],
    },
    { component: 'Dropdown', bulma: ['components/dropdown'], buefy: ['dropdown'] },
    { component: 'Field', bulma: ['form/tools'], buefy: ['form'] },
    { component: 'Image', bulma: ['elements/image'], buefy: ['image'] },
    { component: 'Input', bulma: ['form/input-textarea'], needs: ['Field'] },
    { component: 'Loading', buefy: ['loading'] },
    { component: 'Menu', bulma: ['components/menu'], buefy: ['menu'] },
    {
        component: 'Message',
        bulma: ['components/message', 'elements/delete', 'layout/media'],
        buefy: ['message'],
        needs: ['Progress'],
    },
    { component: 'Modal', bulma: ['components/modal'], buefy: ['modal'] },
    { component: 'Navbar', bulma: ['components/navbar'], buefy: ['navbar'] },
    {
        component: 'Notification',
        bulma: ['elements/delete', 'elements/notification', 'layout/media'],
        buefy: ['message', 'notices', 'notification'],
        needs: ['Progress'],
    },
    { component: 'Numberinput', buefy: ['numberinput'], needs: ['Button', 'Input'] },
    { component: 'Otpinput', buefy: ['otpinput'], needs: ['Input'] },
    {
        component: 'Pagination',
        bulma: ['components/pagination'],
        buefy: ['pagination'],
        needs: ['Input'],
    },
    { component: 'Progress', bulma: ['elements/progress'], buefy: ['progress'] },
    {
        component: 'Radio',
        bulma: ['form/checkbox-radio'],
        buefy: ['radio'],
        needs: ['Button', 'Field'],
    },
    { component: 'Rate', buefy: ['rate'] },
    { component: 'Select', bulma: ['form/select'], buefy: ['select'], needs: ['Field'] },
    {
        component: 'Sidebar',
        bulma: ['components/modal', 'components/navbar'],
        buefy: ['sidebar'],
    },
    { component: 'Skeleton', bulma: ['base/skeleton'], buefy: ['skeleton'] },
    { component: 'Slider', buefy: ['slider'], needs: ['Tooltip'] },
    { component: 'Snackbar', buefy: ['notices'], needs: ['Button'] },
    { component: 'Steps', bulma: ['components/pagination'], buefy: ['steps'] },
    { component: 'Switch', buefy: ['switch'] },
    {
        component: 'Table',
        bulma: ['elements/delete', 'elements/table', 'layout/level'],
        buefy: ['table'],
        needs: ['Button', 'Checkbox', 'Loading', 'Pagination', 'Select'],
    },
    { component: 'Tabs', bulma: ['components/tabs'], buefy: ['tabs'] },
    { component: 'Tag', bulma: ['elements/delete', 'elements/tag'], buefy: ['tag'] },
    { component: 'Taginput', buefy: ['taginput'], needs: ['Autocomplete', 'Tag'] },
    {
        component: 'Theme Switcher',
        bulma: ['helpers/visibility'],
        buefy: ['themeswitcher'],
        needs: ['Button', 'Dropdown', 'Radio', 'Switch'],
    },
    {
        component: 'Timepicker',
        buefy: ['timepicker'],
        needs: ['Dropdown', 'Input', 'Select'],
    },
    { component: 'Toast', buefy: ['notices'] },
    { component: 'Tooltip', buefy: ['tooltip'] },
    { component: 'Tree', buefy: ['tree'], needs: ['Checkbox'] },
    { component: 'Upload', bulma: ['form/file'], buefy: ['upload'], needs: ['Field'] },
]
