import { formProps, noEffect } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'String, Object (Color)',
                values: '—',
                default: '—',
            },
            {
                name: '<code>representation</code>',
                description: 'Representation of Saturation & Lightness values',
                type: 'String',
                values: '<code>triangle</code>, <code>square</code>',
                default: '<code>"triangle"</code>',
            },
            {
                name: '<code>alpha</code>',
                description: 'Allow color with transparency',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>color-formatter</code>',
                description: 'Function to format color to a string for display in the button',
                type: 'Function',
                values: '—',
                default:
                    "<code>(color) => color.toString(color.alpha < 255 ? 'hexa' : 'hex')</code>",
            },
            {
                name: '<code>color-parser</code>',
                description: 'Function to parse value to a color',
                type: 'Function',
                values: '—',
                default: '<code>(color) => Color.parse(color)</code>',
            },
            {
                ...formProps.size,
                description: 'Vertical size of the trigger button, or of the native color input',
            },
            {
                name: '<code>inline</code>',
                description: 'Colorpicker is shown inline, button is removed',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>position</code>',
                description: 'Optional, position of the colorpicker relative to the button',
                type: 'String',
                values: '<code>is-top-right</code>, <code>is-top-left</code>, <code>is-bottom-left</code>, <code>is-auto-right</code>, <code>is-auto-left</code>',
                default: 'Bottom right',
            },
            {
                name: '<code>open-on-focus</code>',
                description:
                    'Open the colorpicker when its trigger (the default button or the <code>trigger</code> slot) receives keyboard or programmatic focus. A mouse or touch press opens it with the click as usual.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>focusable</code>',
                description: 'Colorpicker container can be focused',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>trap-focus</code>',
                description: `Trap focus inside the colorpicker.`,
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>close-on-click</code>',
                description:
                    '<em>Deprecated:</em> has no effect. The colorpicker stays open while a color is picked and closes on a click outside or <kbd>Escape</kbd>.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>append-to-body</code>',
                description: 'Append colorpicker dropdown to body (prevents event bubbling)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>render-on-open</code>',
                description:
                    'Render the colors when the picker opens for the first time, not with the page. See <code>render-on-open</code> on the Dropdown page for what else changes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>mobile-native</code>',
                description:
                    'Use native mobile color picker. It cannot change the transparency, which stays as it is.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>disabled</code>',
                description: 'Disable the colorpicker',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>horizontal-color-picker</code>',
                description: 'Horizontal layout for the color picker',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            { ...formProps.expanded, description: 'Makes the trigger button fill the width' },
            {
                name: '<code>mobile-modal</code>',
                description: 'Use modal on mobile devices',
                type: 'Boolean',
                values: '—',
                default:
                    '<code>true</code>. Can be changed via <code>defaultDatepickerMobileModal</code> config option.',
            },
            {
                ...formProps.rounded,
                description: 'Makes the trigger button or the native color input rounded',
            },
            {
                ...formProps.loading,
                description:
                    'Add the loading state to the trigger button or the native color input',
            },
            {
                ...formProps.icon,
                description: 'Icon name for the trigger button or the native color input',
            },
            formProps.iconPack,
            noEffect(formProps.maxlength),
            formProps.useHtml5Validation,
            formProps.validationMessage,
            noEffect(formProps.locale),
            formProps.statusIcon,
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;div&gt; element or to the trigger button, or the native &lt;input&gt; element on mobile. If <code>true</code>, they are applied to the root &lt;div&gt; element. An <code>id</code> that the <code>label-for</code> of the parent &lt;b-field&gt; points at goes to the button or the native element instead when one is rendered, so the label is associated with it.',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>true</code>. Can be changed via <code>defaultCompatFallthrough</code> config option.',
            },
            formProps.idOnInput,
            {
                name: 'Any native attribute',
                description: '—',
                type: '—',
                values: '—',
                default: '—',
            },
        ],
        slots: [
            {
                name: 'trigger',
                description: 'Custom trigger button',
                props: '—',
            },
            {
                name: 'header',
                description: 'Header content in the colorpicker dropdown',
                props: '—',
            },
            {
                name: 'footer',
                description: 'Footer content in the colorpicker dropdown (default slot)',
                props: '<code>color: Color</code>',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description:
                    'Triggers when the value of colorpicker is changed (Vue 3 v-model event)',
                parameters: '<code>value: Color</code>',
            },
            {
                name: '<code>active-change</code>',
                description: 'Triggers when the colorpicker opens or closes',
                parameters: '<code>active: Boolean</code>',
            },
            {
                name: '<code>focus</code>',
                description: 'Triggers when colorpicker receives focus',
                parameters: '<code>event: $event</code>',
            },
            {
                name: '<code>blur</code>',
                description: 'Triggers when colorpicker loses focus',
                parameters: '<code>event: $event</code>',
            },
        ],
        methods: [
            {
                name: '<code>focus()</code>',
                description: 'Set focus on the colorpicker',
                return: '—',
            },
            {
                name: '<code>checkHtml5Validity()</code>',
                description: 'Check HTML5 validation, returns validation state',
                return: '<code>Boolean</code>',
            },
            {
                name: '<code>togglePicker(active: Boolean)</code>',
                description: 'Toggle colorpicker visibility',
                return: '—',
            },
        ],
    },
]
