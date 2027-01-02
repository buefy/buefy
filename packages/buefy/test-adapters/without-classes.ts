/**
 * HTML without its classes, and without the line breaks that depend on how long they are. An
 * adapter changes nothing else, so the tests compare this with the snapshots of Bulma.
 */
export const withoutClasses = (html: string) =>
    html.replace(/\n +/g, ' ').replace(/ class(="[^"]*")?(?=[ >])/g, '')
