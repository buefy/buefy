export default [
    {
        title: 'Dropdown',
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'Any',
                values: '—',
                default: '<code>null</code>',
            },
            {
                name: '<code>triggers</code>',
                description: 'Dropdown will be triggered by any events',
                type: 'Array',
                values: '<code>click</code>,<code>hover</code>,<code>contextmenu</code>,<code>focus</code>',
                default: "<code>['click']</code>",
            },
            {
                name: '<code>position</code>',
                description:
                    'Optional, position of the dropdown relative to the trigger. The <code>is-auto-*</code> positions open upward when there is not enough room below',
                type: 'String',
                values: '<code>is-top-right</code>, <code>is-top-left</code>, <code>is-bottom-left</code>, <code>is-auto-right</code>, <code>is-auto-left</code>',
                default: 'Bottom right',
            },
            {
                name: '<code>disabled</code>',
                description: 'Disables dropdown',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>animation</code>',
                description: 'Custom animation (transition name)',
                type: 'String',
                values: '—',
                default: '<code>fade</code>',
            },
            {
                name: '<code>inline</code>',
                description: 'Dropdown content (items) are shown inline, trigger is removed',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>mobile-modal</code>',
                description: 'Dropdown content (items) are shown into a modal on mobile',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>expanded</code>',
                description: 'Dropdown will be expanded (full-width)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>aria-role</code>',
                description:
                    'Role of the menu for screen readers. Use <code>menu</code> for actions, <code>listbox</code> when the dropdown replaces a native select, <code>list</code> for links and <code>dialog</code> for other content, such as a form. The label or the text of the trigger names a <code>listbox</code> or a <code>dialog</code>.',
                type: 'String',
                values: '<code>list</code>, <code>menu</code>, <code>dialog</code>, <code>listbox</code>',
                default: '—',
            },
            {
                name: '<code>aria-label</code>',
                description:
                    'Name of the menu for screen readers, if it has an <code>aria-role</code>. Without it, a <code>listbox</code> or a <code>dialog</code> is named like its trigger. An <code>inline</code> <code>listbox</code> has no trigger, so it needs this.',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>automatic-roles</code>',
                description:
                    'Give the items and the trigger what fits the <code>aria-role</code> of the dropdown, and name a <code>listbox</code> like its trigger. A valid <code>aria-role</code> on an item wins',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>multiple</code>',
                description: 'Allows multiple selections',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>trap-focus</code>',
                description: `Trap focus inside the dropdown. If it is off, the menu closes when <code>Tab</code> leaves it. Has no effect with <code>inline</code>.`,
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>can-close</code>',
                description: `Can close dropdown by pressing escape or by clicking outside. Escape closes only the menu that was opened last, and then the modal around it. A dropdown that escape can't close leaves the key to the modal.`,
                type: 'Boolean, Array',
                values: '<code>escape</code>, <code>outside</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>close-on-click</code>',
                description: 'Close dropdown when content is clicked',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>append-to-body</code>',
                description:
                    "Append dropdown content to body (prevents event bubbling). The menu then doesn't open with the <code>hover</code> trigger",
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>append-to-body-copy-parent</code>',
                description:
                    'Copy parent classes when appending to body, without their layout, such as padding and alignment',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>scrollable</code>',
                description: 'Dropdown content will be scrollable',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>max-height</code>',
                description: 'Max height of dropdown content',
                type: 'String, Number',
                values: '—',
                default: '<code>200</code>',
            },
            {
                name: '<code>trigger-tabindex</code>',
                description:
                    'Set the tabindex attribute on the dropdown trigger div (-1 to prevent selection via tab key)',
                type: 'Number',
                values: '-',
                default: '<code>0</code>',
            },
            {
                name: '<code>keyboard-navigation</code>',
                description:
                    'Move between the items with the arrow keys, <code>Home</code>, <code>End</code> and letters, and into the menu when a key opens it. Has no effect with <code>aria-role="dialog"</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>render-on-open</code>',
                description:
                    'Render the content of the menu when it opens for the first time, not with the page. After that it stays rendered. Until then, the items are not in the HTML, also not on a server. Has no effect with <code>inline</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
        ],
        slots: [
            {
                name: 'default',
                description: 'Items of the dropdown',
                props: '—',
            },
            {
                name: '<code>trigger</code>',
                description:
                    'Trigger content for the dropdown. <code>active</code> stays <code>false</code> while the dropdown is only open because of the <code>hover</code> trigger',
                props: '<code>active: Boolean</code>',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the selected value changes (v-model event)',
                parameters: '<code>value: Any | Any[]</code>',
            },
            {
                name: '<code>change</code>',
                description: 'Triggers when an item is selected',
                parameters: '<code>value: String</code>',
            },
            {
                name: '<code>active-change</code>',
                description:
                    'Triggers when dropdown is activated or deactivated (visibility of list)',
                parameters: '<code>active: Boolean</code>',
            },
        ],
        methods: [
            {
                name: '<code>toggle</code>',
                description: 'Toggle activation (dropdown list visibility)',
            },
        ],
    },
    {
        title: 'Item',
        props: [
            {
                name: '<code>value</code>',
                description: 'The value that will be returned on events and v-model',
                type: 'Any',
                values: '—',
                default: '<code>null</code>',
            },
            {
                name: '<code>separator</code>',
                description: 'Set the item to be a separator',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>disabled</code>',
                description:
                    "Item is disabled. It can still get the focus, and has <code>aria-disabled</code>. A link in it isn't followed",
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>focusable</code>',
                description: 'Item can be focused',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>custom</code>',
                description: 'Item is not a clickable item',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>has-link</code>',
                description: 'Use it if your item is an anchor tag or <code>router-link</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>paddingless</code>',
                description: 'Remove padding',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>aria-role</code>',
                description:
                    'Role of the item for screen readers. Only needed to replace the one that the item gets from the <code>aria-role</code> of the dropdown. An <code>option</code> also gets <code>aria-selected</code>, and a <code>menuitemradio</code> or <code>menuitemcheckbox</code> gets <code>aria-checked</code>.',
                type: 'String',
                values: '<code>listitem</code>, <code>menuitem</code>, <code>menuitemradio</code>, <code>menuitemcheckbox</code>, <code>option</code>',
                default: '—',
            },
        ],
        slots: [
            {
                name: 'default',
                description: '',
                props: '',
            },
        ],
        events: [
            {
                name: '<code>click</code>',
                description: 'Triggers when the item is clicked',
                parameters: '—',
            },
        ],
    },
]
