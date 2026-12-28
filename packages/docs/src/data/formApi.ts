/**
 * Table rows of the props and events that the form components share, so that every page says
 * the same about them. An API file imports only from here, so that `generate:mcp` can read it.
 */
export const formProps = {
    size: {
        name: '<code>size</code>',
        description: 'Vertical size of input, optional',
        type: 'String',
        values: '<code>is-small</code>, <code>is-medium</code>, <code>is-large</code>',
        default: '—',
    },
    expanded: {
        name: '<code>expanded</code>',
        description: 'Makes input full width when inside a grouped or addon field',
        type: 'Boolean',
        values: '—',
        default: '<code>false</code>',
    },
    loading: {
        name: '<code>loading</code>',
        description: 'Add the loading state to the input',
        type: 'Boolean',
        values: '—',
        default: '<code>false</code>',
    },
    rounded: {
        name: '<code>rounded</code>',
        description: 'Makes the input rounded',
        type: 'Boolean',
        values: '—',
        default: '<code>false</code>',
    },
    icon: {
        name: '<code>icon</code>',
        description: 'Icon name to be added',
        type: 'String',
        values: '—',
        default: '—',
    },
    iconPack: {
        name: '<code>icon-pack</code>',
        description: 'Icon pack to use',
        type: 'String',
        values: '<code>mdi</code>, <code>fa</code>, <code>fas</code>, <code>far</code>, <code>fad</code>, <code>fab</code>, <code>fal</code>',
        default: '<code>mdi</code>',
    },
    maxlength: {
        name: '<code>maxlength</code>',
        description: 'Same as native <code>maxlength</code>, plus character counter',
        type: 'Number, String',
        values: '—',
        default: '—',
    },
    useHtml5Validation: {
        name: '<code>use-html5-validation</code>',
        description: 'Enable HTML5 native validation',
        type: 'Boolean',
        values: '—',
        default:
            '<code>true</code>. Can be changed via <code>defaultUseHtml5Validation</code> config option.',
    },
    validationMessage: {
        name: '<code>validation-message</code>',
        description: 'The message which is shown when a validation error occurs',
        type: 'String',
        values: '—',
        default: '—',
    },
    locale: {
        name: '<code>locale</code>',
        description:
            'Accept a string with a BCP 47 language tag, or an array of such strings. See <a href="https://www.unicode.org/reports/tr35/tr35.html#BCP_47_Conformance" target="_blank">Unicode BCP 47 locale identifier</a>',
        type: 'String, Array of String',
        values: '—',
        default: '<code>undefined</code>: default to browser locale.',
    },
    idOnInput: {
        name: '<code>id-on-input</code>',
        description:
            'Puts the <code>id</code> on the native element, such as the &lt;input&gt;, while <code>class</code> and <code>style</code> stay on the root element. If there is no native element, such as in an inline picker, the <code>id</code> stays on the root element.',
        type: 'Boolean',
        values: '—',
        default:
            '<code>false</code>. Can be changed via <code>defaultIdOnInput</code> config option.',
    },
    statusIcon: {
        name: '<code>status-icon</code>',
        description: 'Show status icon using field and variant prop',
        type: 'Boolean',
        values: '—',
        default:
            '<code>true</code>. Can be changed via <code>defaultStatusIcon</code> config option.',
    },
}

export const formEvents = {
    focus: {
        name: '<code>focus</code>',
        description: 'Triggers when input receives focus',
        parameters: '<code>event: Event</code>',
    },
    blur: {
        name: '<code>blur</code>',
        description: 'Triggers when input loses focus',
        parameters: '<code>event: Event</code>',
    },
}

/**
 * Marks the row of a prop or event that the component accepts but ignores. It stays listed,
 * because the types and editors still offer it.
 *
 * @param hint - What to use instead.
 */
export function noEffect<T extends { description: string }>(row: T, hint = ''): T {
    return { ...row, description: `<em>Deprecated:</em> has no effect.${hint && ` ${hint}`}` }
}
