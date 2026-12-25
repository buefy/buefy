// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy, * as exported from './index'

/** One template for each exported component, with the parent or data that it needs. */
const templates: Record<string, string> = {
    BAutocomplete: `<b-autocomplete model-value="a" :data="['a', 'b']" open-on-focus />`,
    BBadge: `<b-badge value="3"><b-button>Inbox</b-button></b-badge>`,
    BBreadcrumb: `<b-breadcrumb><b-breadcrumb-item href="/">Home</b-breadcrumb-item></b-breadcrumb>`,
    BBreadcrumbItem: `<b-breadcrumb><b-breadcrumb-item active>Page</b-breadcrumb-item></b-breadcrumb>`,
    BButton: `<b-button type="is-primary" icon-left="check">Save</b-button>`,
    BCarousel: `<b-carousel><b-carousel-item>One</b-carousel-item><b-carousel-item>Two</b-carousel-item></b-carousel>`,
    BCarouselItem: `<b-carousel><b-carousel-item>One</b-carousel-item></b-carousel>`,
    BCarouselList: `<b-carousel-list :data="[{ image: '/a.png' }, { image: '/b.png' }]" />`,
    BCheckbox: `<b-checkbox :model-value="true">Agree</b-checkbox>`,
    BCheckboxButton: `<b-checkbox-button :model-value="['a']" native-value="a">A</b-checkbox-button>`,
    BClockpicker: `<b-clockpicker :model-value="date" inline />`,
    BCollapse: `<b-collapse><template #trigger>Open</template>Content</b-collapse>`,
    BColorpicker: `<b-colorpicker model-value="#ff0000" inline />`,
    BDatepicker: `<b-datepicker :model-value="date" inline />`,
    BDatetimepicker: `<b-datetimepicker :model-value="date" inline />`,
    BDialog: `<b-dialog message="Sure?" model-value />`,
    BDropdown: `<b-dropdown inline><b-dropdown-item value="a">A</b-dropdown-item></b-dropdown>`,
    BDropdownItem: `<b-dropdown inline model-value="a"><b-dropdown-item value="a">A</b-dropdown-item></b-dropdown>`,
    BField: `<b-field label="Name" message="Required" type="is-danger" grouped><b-input /></b-field>`,
    BIcon: `<b-icon icon="check" />`,
    BImage: `<b-image src="/a.png" alt="A" ratio="1by1" />`,
    BInput: `<b-input model-value="a" type="password" password-reveal maxlength="10" />`,
    BLoading: `<b-loading model-value :is-full-page="false" />`,
    BMenu: `<b-menu><b-menu-list label="Menu"><b-menu-item label="Home" /></b-menu-list></b-menu>`,
    BMenuItem: `<b-menu><b-menu-list><b-menu-item label="A" expanded><b-menu-item label="B" /></b-menu-item></b-menu-list></b-menu>`,
    BMenuList: `<b-menu><b-menu-list label="Menu" icon="cog" /></b-menu>`,
    BMessage: `<b-message title="Title" type="is-info" has-icon>Text</b-message>`,
    BModal: `<b-modal model-value>Content</b-modal>`,
    BNavbar: `<b-navbar><template #brand><b-navbar-item>Brand</b-navbar-item></template><template #start><b-navbar-item>Home</b-navbar-item></template></b-navbar>`,
    BNavbarDropdown: `<b-navbar><template #start><b-navbar-dropdown label="More"><b-navbar-item>A</b-navbar-item></b-navbar-dropdown></template></b-navbar>`,
    BNavbarItem: `<b-navbar><template #end><b-navbar-item tag="div">Home</b-navbar-item></template></b-navbar>`,
    BNotification: `<b-notification has-icon type="is-info">Text</b-notification>`,
    BNumberinput: `<b-numberinput :model-value="3" />`,
    BPagination: `<b-pagination :model-value="2" :total="100" :per-page="10" />`,
    BPaginationButton: `<b-pagination :model-value="1" :total="20" :per-page="10"><template #default="{ page }"><b-pagination-button :page="page" /></template></b-pagination>`,
    BProgress: `<b-progress :value="40" show-value />`,
    BProgressBar: `<b-progress><template #bar><b-progress-bar :value="40" show-value /></template></b-progress>`,
    BRadio: `<b-radio model-value="a" native-value="a">A</b-radio>`,
    BRadioButton: `<b-radio-button model-value="a" native-value="a">A</b-radio-button>`,
    BRate: `<b-rate :model-value="3" show-score />`,
    BSelect: `<b-select model-value="a" placeholder="Pick"><option value="a">A</option></b-select>`,
    BSidebar: `<b-sidebar model-value position="static">Content</b-sidebar>`,
    BSkeleton: `<b-skeleton :count="2" />`,
    BSlider: `<b-slider :model-value="20" ticks :step="20" />`,
    BSliderTick: `<b-slider :model-value="2" :max="10"><b-slider-tick :value="5">Half</b-slider-tick></b-slider>`,
    BSnackbar: `<b-snackbar message="Saved" />`,
    BStepItem: `<b-steps><b-step-item label="One">First</b-step-item></b-steps>`,
    BSteps: `<b-steps><b-step-item label="One">First</b-step-item><b-step-item label="Two">Second</b-step-item></b-steps>`,
    BSwitch: `<b-switch :model-value="true">On</b-switch>`,
    BTabItem: `<b-tabs><b-tab-item label="One">First</b-tab-item></b-tabs>`,
    BTable: `<b-table :data="rows" :columns="[{ field: 'name', label: 'Name', sortable: true, searchable: true }]" checkable paginated detailed detail-key="id" :opened-detailed="[1]"><template #detail="{ row }">{{ row.name }}</template></b-table>`,
    BTableColumn: `<b-table :data="rows"><b-table-column field="name" label="Name" v-slot="{ row }">{{ row.name }}</b-table-column></b-table>`,
    BTabs: `<b-tabs><b-tab-item label="One">First</b-tab-item><b-tab-item label="Two">Second</b-tab-item></b-tabs>`,
    BTag: `<b-tag closable>New</b-tag>`,
    BTaginput: `<b-taginput :model-value="['a', 'b']" autocomplete :data="['c']" />`,
    BTaglist: `<b-taglist attached><b-tag>A</b-tag><b-tag>B</b-tag></b-taglist>`,
    BThemeSwitcher: `<b-theme-switcher />`,
    BTimepicker: `<b-timepicker :model-value="date" inline />`,
    BToast: `<b-toast message="Saved" />`,
    BTooltip: `<b-tooltip label="Help" always>Text</b-tooltip>`,
    BTree: `<b-tree :data="[{ id: 1, label: 'A', children: [{ id: 2, label: 'B' }] }]" />`,
    BUpload: `<b-upload multiple drag-drop>Drop</b-upload>`,
}

/** These open in `mounted()`, which doesn't run on a server, so they render nothing there. */
const openedOnMount = ['BDialog', 'BSnackbar', 'BToast']

const render = (template: string) => {
    const app = createSSRApp({
        // the plugin doesn't register these two
        components: { BSnackbar: exported.BSnackbar, BToast: exported.BToast },
        template,
        data: () => ({
            date: new Date(2026, 0, 15, 10, 30),
            rows: [
                { id: 1, name: 'Ada' },
                { id: 2, name: 'Alan' },
            ],
        }),
    })
    app.use(Buefy)
    return renderToString(app)
}

describe('on a server', () => {
    const logged = vi.fn()

    beforeEach(() => {
        logged.mockClear()
        vi.spyOn(console, 'warn').mockImplementation(logged)
        vi.spyOn(console, 'error').mockImplementation(logged)
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.useRealTimers()
    })

    it('has a template for every exported component', () => {
        const components = Object.keys(exported).filter((name) => /^B[A-Z]/.test(name))
        expect(Object.keys(templates).sort()).toEqual(components.sort())
    })

    it.each(Object.keys(templates))('renders %s', async (name) => {
        expect(typeof window).toBe('undefined')
        const html = await render(templates[name])
        expect(/<[a-z]/.test(html)).toBe(!openedOnMount.includes(name))
        expect(logged.mock.calls).toEqual([])
    })

    describe.each(Object.keys(templates))('%s', (name) => {
        // fix #4517, then remove this exception
        it('is the same for each request', { fails: name === 'BColorpicker' }, async () => {
            vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 0, 15, 12) })
            const html = await render(templates[name])
            // a later request, to notice ids made from the time
            vi.setSystemTime(Date.now() + 1000)
            expect(await render(templates[name])).toBe(html)
        })
    })
})
