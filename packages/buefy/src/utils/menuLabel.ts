/** Attributes for the element that needs the name. Empty if nothing tells one. */
export interface MenuLabel {
    'aria-label'?: string
    'aria-labelledby'?: string
}

/**
 * Names a menu like the control that opens it: a list or dialog without a name is an error in
 * accessibility checks. An app already labels the control, in its own language.
 *
 * @remarks
 * Call it when the menu opens, because Vue doesn't know about a `<label>` elsewhere on the page.
 *
 * @param control - The input or button, or anything else that the app uses as a trigger.
 */
export function getMenuLabel(control: HTMLElement | null | undefined): MenuLabel {
    if (!control) return {}
    const labelledby = control.getAttribute('aria-labelledby')
    if (labelledby) return { 'aria-labelledby': labelledby }
    const { labels, placeholder } = control as HTMLInputElement
    const labelText = Array.from(labels ?? [])
        // a label around the whole component contains the menu too
        .filter((label) => !label.contains(control))
        .map((label) => label.textContent?.trim())
        .join(' ')
    // the text in a field is its value, and not its name
    const isField = control.matches('input, textarea, select')
    const label =
        control.getAttribute('aria-label') ||
        labelText ||
        (!isField && control.textContent?.trim()) ||
        control.title ||
        placeholder
    return label ? { 'aria-label': label } : {}
}
