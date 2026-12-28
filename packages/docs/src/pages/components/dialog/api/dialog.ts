export default [
    {
        props: [
            {
                name: '<code>type</code>',
                description:
                    'Type (color) of the confirm button (and the icon if <code>hasIcon</code>)',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've set in the <code>$colors</code> list on Sass`,
                default: '<code>is-primary</code>',
            },
            {
                name: '<code>title</code>',
                description: 'Dialog title',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>message</code>',
                description:
                    'Message text (can contain HTML), or VNodes that are created anew for each call. <div class="notification is-danger">Dynamically rendering arbitrary HTML on your website can be very dangerous because it can easily lead to <a href="https://en.wikipedia.org/wiki/Cross-site_scripting" target="_blank" rel="noopener">XSS vulnerabilities</a>. Only use HTML interpolation on trusted content and never on user-provided content.</div>',
                type: 'String, Array<VNode>',
                values: '—',
                default: '—',
            },
            {
                name: '<code>hasIcon</code>',
                description:
                    'Adds an icon on the left side depending on the <code>type</code> or <code>icon</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>icon</code>',
                description: 'Icon name if <code>hasIcon</code>, optional',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>iconPack</code>',
                description: 'Icon pack to use if <code>hasIcon</code>, optional',
                type: 'String',
                values: '<code>mdi</code>, <code>fa</code>, <code>fas</code>, <code>far</code>, <code>fad</code>, <code>fal</code>',
                default: '—',
            },
            {
                name: '<code>size</code>',
                description: "Dialog's size, optional",
                type: 'String',
                values: '<code>is-small</code>, <code>is-medium</code>, <code>is-large</code>',
                default: '—',
            },
            {
                name: '<code>animation</code>',
                description: 'Custom animation (transition name)',
                type: 'String',
                values: '—',
                default: '<code>zoom-out</code>',
            },
            {
                name: '<code>confirmText</code>',
                description: 'Text of the confirm button',
                type: 'String',
                values: '—',
                default: '<code>OK</code>',
            },
            {
                name: '<code>cancelText</code>',
                description: 'Text of the cancel button',
                type: 'String',
                values: '—',
                default: '<code>Cancel</code>',
            },
            {
                name: '<code>canCancel</code>',
                description: `Can close dialog by clicking cancel button, pressing escape or clicking outside. Escape closes only the modal, dialog, sidebar or loading that was opened last. This includes open dropdowns, autocompletes and pickers. A dialog that can't be canceled keeps the ones below it open.`,
                type: 'Boolean, Array',
                values: '<code>escape</code>, <code>button</code>, <code>outside</code>',
                default: `<code>true</code> for Confirm/Prompt, <code>false</code> for Alert`,
            },
            {
                name: '<code>inputAttrs</code>',
                description: `Prompt only: input's attributes`,
                type: 'Object',
                values: 'Any HTML5 input attribute',
                default: '<code>{}</code>',
            },
            {
                name: '<code>onConfirm</code>',
                description: 'Callback function when the confirm button is clicked',
                type: 'Function (value: String, dialog: VueInstance)',
                values: '—',
                default: '—',
            },
            {
                name: '<code>closeOnConfirm</code>',
                description:
                    'Turning this prop into false allows to make async requests in <code>onConfirm</code> callback',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>onCancel</code>',
                description:
                    'Callback function when the dialog is canceled (cancel button is clicked / pressed escape / clicked outside)',
                type: 'Function',
                values: '—',
                default: '—',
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
                name: '<code>container</code>',
                description:
                    'DOM element the dialog will be created on. Note that this also changes the <code>position</code> of the dialog from <code>fixed</code> to <code>absolute</code>. Meaning that the container should be <code>fixed</code>. Also note that this will override the <code>defaultContainerElement</code> if you specified it in your Buefy Constructor Options. See Constructor options for more details.',
                type: 'String',
                values: '—',
                default: '<code>body</code>',
            },
            {
                name: '<code>focusOn</code>',
                description: 'Focus on confirm or cancel button (when dialog is not prompt)',
                type: 'String',
                values: '<code>confirm</code>, <code>cancel</code>',
                default: '<code>confirm</code>',
            },
            {
                name: '<code>trap-focus</code>',
                description: `Keep the focus inside the dialog when the user presses Tab or Shift+Tab, or clicks on its text or background.`,
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>aria-role</code>',
                description: `Role attribute to be passed to modal container for better accessibility.`,
                type: 'String',
                values: '<code>dialog</code>, <code>alertdialog</code>',
                default: '—',
            },
            {
                name: '<code>aria-modal</code>',
                description: `Improve accessiblity when enabled.`,
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>v-model</code>',
                description:
                    'Whether the dialog is open, for a dialog in a template. It always opens as soon as it is rendered, also if this is <code>false</code>, so use <code>v-if</code> to keep it closed at first. Later changes close it and open it again.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>width</code>',
                description:
                    '<em>Deprecated:</em> has no effect. Put a class in <code>custom-content-class</code>, and set the width in CSS: <code>.dialog .modal-card.my-width { width: 800px; max-width: calc(100% - 40px) }</code>',
                type: 'String, Number',
                values: '—',
                default: '<code>960</code>',
            },
            {
                name: '<code>full-screen</code>',
                description: '<em>Deprecated:</em> has no effect. Use Modal for a full screen.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>auto-focus</code>',
                description:
                    '<em>Deprecated:</em> has no effect. A dialog always focuses its field or a button, which <code>focus-on</code> chooses.',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>custom-class</code>',
                description: 'Custom class to apply to the dialog',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>custom-content-class</code>',
                description: 'Custom class to apply to the dialog content',
                type: 'String, Array, Object',
                values: '—',
                default: '—',
            },
            {
                name: '<code>aria-label</code>',
                description:
                    'Accessible name of a dialog with an <code>aria-role</code>. The title if you leave it out, or the message if there is no title',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>close-button-aria-label</code>',
                description: '<em>Deprecated:</em> has no effect. A dialog has no close button.',
                type: 'String',
                values: '—',
                default: '<code>close</code>',
            },
            {
                name: '<code>destroy-on-hide</code>',
                description:
                    '<em>Deprecated:</em> has no effect. A dialog always removes its content when it closes.',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>component</code>',
                description: '<em>Deprecated:</em> has no effect.',
                type: 'Object, Function, String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>content</code>',
                description: '<em>Deprecated:</em> has no effect.',
                type: 'String, Object, Array<VNode>',
                values: '—',
                default: '—',
            },
            {
                name: '<code>props</code>',
                description: '<em>Deprecated:</em> has no effect.',
                type: 'Object',
                values: '—',
                default: '—',
            },
            {
                name: '<code>events</code>',
                description: '<em>Deprecated:</em> has no effect.',
                type: 'Object',
                values: '—',
                default: '<code>{}</code>',
            },
            {
                name: '<code>has-modal-card</code>',
                description: '<em>Deprecated:</em> has no effect.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>render-on-mounted</code>',
                description: '<em>Deprecated:</em> has no effect.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
        ],
        events: [
            {
                name: '<code>confirm</code>',
                description: 'Triggers when the confirm button is clicked',
                parameters: '<code>value: String, dialog: VueInstance</code>',
            },
            {
                name: '<code>cancel</code>',
                description: 'Triggers when the dialog is canceled',
                parameters: '<code>method: String</code>',
            },
            {
                name: '<code>close</code>',
                description:
                    'Triggers when the dialog is closed. The focus then returns to the element that had it before the dialog opened, unless you move it somewhere else here or later.',
                parameters: '—',
            },
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the dialog visibility changes (v-model event)',
                parameters: '<code>active: Boolean</code>',
            },
            {
                name: '<code>after-enter</code>',
                description: 'Triggers after the dialog enter transition completes',
                parameters: '—',
            },
            {
                name: '<code>after-leave</code>',
                description: 'Triggers after the dialog leave transition completes',
                parameters: '—',
            },
        ],
        methods: [
            {
                name: '<code>confirm</code>',
                description: 'Trigger the confirm action (validates input if prompt dialog)',
            },
            {
                name: '<code>close</code>',
                description: 'Close the dialog',
            },
            {
                name: '<code>cancel</code>',
                description: 'Cancel the dialog',
                parameters: '<code>method: String</code>',
            },
            {
                name: '<code>startLoading</code>',
                description: 'Start the loading state for the confirm button',
            },
            {
                name: '<code>cancelLoading</code>',
                description: 'Cancel the loading state for the confirm button',
            },
        ],
    },
]
