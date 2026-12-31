export default [
    {
        title: 'Sidebar',
        props: [
            {
                name: '<code>v-model</code>',
                description:
                    'To control the behaviour of the sidebar programmatically (two-way binding)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>position</code>',
                description: 'Set display position of sidebar',
                type: 'String',
                values: '<code>fixed</code>,<code>static</code>,<code>absolute</code>',
                default: '<code>fixed</code>',
            },
            {
                name: '<code>type</code>',
                description: 'Type (color) of the background, optional',
                type: 'String, Object',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                  <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                  <code>is-warning</code>, <code>is-danger</code>,
                  and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '—',
            },
            {
                name: '<code>can-cancel</code>',
                description: `Can close Sidebar pressing escape or clicking outside. Only applies when <code>position</code> is <code>fixed</code>. Escape closes only the modal, dialog, sidebar or loading that was opened last. This includes open dropdowns, autocompletes and pickers. A sidebar that Escape can't close leaves it to the ones below. A click in one that was opened later, such as a modal, doesn't count as a click outside.`,
                type: 'Boolean, Array',
                values: '<code>escape</code>, <code>outside</code>',
                default: `<code>['escape', 'outside']</code>`,
            },
            {
                name: '<code>on-cancel</code>',
                description: `Callback function to call after user canceled (clicked 'X' / pressed escape / clicked outside)`,
                type: 'Function',
                values: '—',
                default: '—',
            },
            {
                name: '<code>fullwidth</code>',
                description:
                    'Show sidebar in fullwidth. A close button will be present for a fullwidth sidebar, at the top on the side where a line starts. To move it to the other side of a fixed sidebar, set the CSS variables <code>--bulma-modal-close-top</code> and <code>--bulma-modal-close-right</code> on <code>.b-sidebar</code>, for example to <code>1.25rem</code>.',
                type: 'Boolean',
                values: '-',
                default: '<code>false</code>',
            },
            {
                name: '<code>fullheight</code>',
                description: 'Show sidebar in fullheight.',
                type: 'Boolean',
                values: '-',
                default: '<code>false</code>',
            },
            {
                name: '<code>mobile</code>',
                description: 'Custom layout on mobile',
                type: 'String',
                values: '<code>fullwidth</code>,<code>reduce</code>,<code>hide</code>',
                default: '—',
            },
            {
                name: '<code>right</code>',
                description: 'Show the sidebar on right',
                type: 'Boolean',
                values: '',
                default: '<code>false</code>',
            },
            {
                name: '<code>overlay</code>',
                description: 'Show an overlay when sidebar is open',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>expand-on-hover</code>',
                description:
                    'Expand sidebar on hover when <code>reduced</code> or <code>mobile</code> is <code>reduce</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>expand-on-hover-fixed</code>',
                description:
                    'Expand sidebar on hover with fixed position when <code>reduced</code> or <code>mobile</code> is <code>reduce</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>reduce</code>',
                description: 'Show a small sidebar',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>scroll</code>',
                description: `<code>clip</code> to remove the <code>&lt;body&gt;</code> scrollbar, <code>keep</code> to have a non scrollable scrollbar
                    to avoid shifting background, but will set <code>&lt;body&gt;</code> to position fixed, might break some layouts`,
                type: 'String',
                values: '<code>clip</code>, <code>keep</code>',
                default: '<code>clip</code>',
            },
            {
                name: '<code>delay</code>',
                description: 'Sidebar delay before it open (number in ms)',
                type: 'Number',
                values: '—',
                default: '<code>0</code>',
            },
        ],
        slots: [
            {
                name: 'default',
                description: 'Content of sidebar',
                props: '—',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when sidebar is opened/closed',
                parameters: '<code>value: Boolean</code>',
            },
            {
                name: '<code>close</code>',
                description:
                    'Triggers when user closed/canceled. If the focus is in the sidebar, it then returns to the element that had it before the sidebar opened, unless you move it somewhere else here or later. With <code>overlay</code>, it also returns after a click on the overlay.',
                parameters: '—',
            },
        ],
        methods: [
            {
                name: '<code>close</code>',
                description: 'Programmatically close the sidebar',
                return: '—',
            },
            {
                name: '<code>cancel</code>',
                description: 'Close the sidebar with a specific cancel method',
                parameters: '<code>method: String, ...args</code>',
                return: '—',
            },
        ],
    },
]
