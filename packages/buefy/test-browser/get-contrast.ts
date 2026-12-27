/** The contrast of a color, as the browser computes it, with the white page. */
export function getContrast(color: string): number {
    const [r, g, b] = color.match(/[\d.]+/g)!.map((part) => {
        const value = Number(part) / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
}
