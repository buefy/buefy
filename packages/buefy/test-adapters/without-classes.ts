/**
 * HTML without its classes, without the `cssPart` prop that a stub shows as an attribute, and without
 * the line breaks that depend on how long they are. An adapter changes nothing else, so the tests
 * compare this with the snapshots of Bulma.
 */
export const withoutClasses = (html: string) =>
    html.replace(/\n +/g, ' ').replace(/ (class(="[^"]*")?|csspart="[^"]*")(?=[ >])/g, '')
