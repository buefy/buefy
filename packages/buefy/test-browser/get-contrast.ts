const getLuminance = (channels: number[]) => {
    const [r, g, b] = channels.map((channel) => {
        const value = channel / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The contrast of a color, as the browser computes it, with the white page. */
export function getContrast(color: string): number {
    return 1.05 / (getLuminance(color.match(/[\d.]+/g)!.map(Number)) + 0.05)
}

/** What is seen of colors on top of each other, in the order in which they are painted. */
const paint = (colors: string[]) => {
    const context = document.createElement('canvas').getContext('2d')!
    for (const color of ['white', ...colors]) {
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
    }
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)]
}

/**
 * The contrast of a color of an element with the backgrounds behind it. They come from its parents,
 * so an element that is moved away from its parent needs a background of its own. For a border and a
 * background, this is the contrast with what is around the element.
 */
export function getContrastBehind(
    element: Element,
    property: 'color' | 'borderTopColor' | 'borderBottomColor' | 'backgroundColor' = 'color',
): number {
    const backgrounds: string[] = []
    let behind = property === 'color' ? element : element.parentElement
    for (; behind; behind = behind.parentElement) {
        backgrounds.unshift(getComputedStyle(behind).backgroundColor)
    }
    const [high, low] = [
        paint(backgrounds),
        paint([...backgrounds, getComputedStyle(element)[property]]),
    ]
        .map(getLuminance)
        .sort((a, b) => b - a)
    return (high + 0.05) / (low + 0.05)
}
