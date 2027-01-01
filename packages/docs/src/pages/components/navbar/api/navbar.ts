export default [
    {
        title: 'Navbar',
        props: [
            {
                name: '<code>transparent</code>',
                description: 'Remove any hover or active background from the navbar items',
                type: 'Boolean',
                values: '—',
                default: 'false',
            },
            {
                name: '<code>fixed-top</code>',
                description: 'Fixes the navbar to the top of the page',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>fixed-bottom</code>',
                description: 'Fixes the navbar to the bottom of the page',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>v-model</code>',
                description: 'To control the behaviour of the mobile menu programmatically',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>centered</code>',
                description: 'To center the navbar-start slot',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>type</code>',
                description:
                    'Type (color) of the background, optional. The texts, the burger and the dropdowns get colors that fit',
                type: 'String, Object',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                  <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                  <code>is-warning</code>, <code>is-danger</code>,
                  and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '—',
            },
            {
                name: '<code>wrapper-class</code>',
                description: 'To wrap the navbar content into an div with the provided class',
                type: 'String, Array, Object',
                values: '—',
                default: '—',
            },
            {
                name: '<code>close-on-click</code>',
                description:
                    'Control the behavior of the mobile menu by clicking on a link or outside the menu',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>mobile-burger</code>',
                description: 'Use to display or not the burger on mobile resolution.',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>spaced</code>',
                description:
                    'Sets Top and Bottom paddings with 1rem, Left and Right paddings with 2rem',
                type: 'Boolean',
                values: '—',
                default: 'false',
            },
            {
                name: '<code>shadow</code>',
                description: 'Add a shadow to navbar',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: 'false',
            },
        ],
        slots: [
            {
                name: 'brand',
                description: 'The slot for the brand logo',
                props: '—',
            },
            {
                name: 'burger',
                description: 'The slot for the burger that triggers the menu toggle',
                props: '<code>isOpened: Boolean</code>, <code>toggleActive: Function</code>',
            },
            {
                name: 'start',
                description: 'Items that will appear on the left',
                props: '—',
            },
            {
                name: 'end',
                description: 'Items that  will appear on the right',
                props: '—',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description:
                    'Triggers when the mobile menu visibility changes (Vue 3 v-model event)',
                parameters: '<code>value: Boolean</code>',
            },
        ],
        methods: [
            {
                name: '<code>toggleActive</code>',
                description: 'Toggle the mobile menu visibility',
                return: '—',
            },
            {
                name: '<code>closeMenu</code>',
                description: 'Close the mobile menu',
                return: '—',
            },
        ],
    },
    {
        title: 'Item',
        props: [
            {
                name: '<code>tag</code>',
                description: 'Sets the type of the component that have to render as navbar-item',
                type: 'String, Object',
                values: "<code>a</code>, <code>router-link</code>, <code>div</code> and it's html attributes like href, to, etc...",
                default: 'a',
            },
            {
                name: '<code>active</code>',
                description: 'Item is active',
                type: 'Boolean',
                values: '-',
                default: 'false',
            },
        ],
        slots: [
            {
                name: 'default',
                description: 'Content of the item',
                props: '—',
            },
        ],
    },
    {
        title: 'Dropdown',
        props: [
            {
                name: '<code>label</code>',
                description: 'Dropdown label text',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>tag</code>',
                description: 'Sets the type of the component that have to render as navbar-item',
                type: 'String, Object',
                values: "<code>a</code>, <code>router-link</code>, <code>div</code> and it's html attributes like href, to, etc...",
                default: 'a',
            },
            {
                name: '<code>hoverable</code>',
                description: 'Dropdown will be triggered by hover instead of click',
                type: 'Boolean',
                values: '-',
                default: 'false',
            },
            {
                name: '<code>active</code>',
                description: 'Item is active',
                type: 'Boolean',
                values: '-',
                default: 'false',
            },
            {
                name: '<code>right</code>',
                description: 'Dropdown will be anchored to the right side',
                type: 'Boolean',
                values: '-',
                default: 'false',
            },
            {
                name: '<code>arrowless</code>',
                description: 'Show/hide arrow icon on dropdown',
                type: 'Boolean',
                values: '-',
                default: 'false',
            },
            {
                name: '<code>boxed</code>',
                description: 'Show a boxed version of the dropdown',
                type: 'Boolean',
                values: '-',
                default: 'false',
            },
            {
                name: '<code>collapsible</code>',
                description: 'Collapsible dropdown on mobile',
                type: 'Boolean',
                values: '',
                default: 'false',
            },
            {
                name: '<code>close-on-click</code>',
                description: 'Close dropdown when clicking inside',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;div&gt; element or the underlying tag. If <code>true</code>, they are applied to the root &lt;div&gt; element, which is compatible with Buefy for Vue 2.',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>true</code>. Can be changed via the <code>defaultCompatFallthrough</code> config option.',
            },
        ],
        slots: [
            {
                name: 'default',
                description: 'Menu item body',
                props: '—',
            },
            {
                name: '<code>label</code>',
                description: 'Dropdown menu custom label',
                props: '-',
            },
        ],
        events: [
            {
                name: '<code>active-change</code>',
                description:
                    'Triggers when dropdown is activated or deactivated (visibility of list)',
                parameters: '<code>active: Boolean</code>',
            },
        ],
        methods: [
            {
                name: '<code>toggleMenu</code>',
                description: 'Toggle the dropdown menu visibility',
                return: '—',
            },
            {
                name: '<code>showMenu</code>',
                description: 'Show the dropdown menu',
                return: '—',
            },
            {
                name: '<code>closeMenu</code>',
                description: 'Close the dropdown menu',
                return: '—',
            },
        ],
    },
]
