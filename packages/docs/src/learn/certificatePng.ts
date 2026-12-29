import { buildCertificate, CODE_FONT, HEIGHT, SITE_FONT, WIDTH } from './certificate'
import type { Certificate, CertificateStyle } from './certificate'

/** Below the picture, where only the test for the font is drawn. */
const TEST_HEIGHT = 60
/**
 * Ten narrow letters. They are about 100 wide in our font, and 240 in the one that takes its
 * place. The two numbers are inside of the second one only.
 */
const TEST_TEXT = 'iiiiiiiiii'
const TEST_FROM = 150
const TEST_WIDTH = 70
/** How long to wait for the fonts before each further try, in ms. */
const WAITS = [50, 150, 400]

async function fetchAsDataUrl(url: string): Promise<string> {
    // The page has just loaded these files, so there is no need to ask whether they are current
    const response = await fetch(url, { cache: 'force-cache' })
    if (!response.ok) throw new Error(`${url} returned ${response.status}`)
    const blob = await response.blob()
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })
}

const files = new Map<string, Promise<string>>()

/** Reads each file once, so that the picture can still be made when the reader is offline. */
function readAsDataUrl(url: string): Promise<string> {
    const known = files.get(url)
    if (known) return known
    const file = fetchAsDataUrl(url)
    files.set(url, file)
    file.catch(() => files.delete(url))
    return file
}

/** Whether a font file is for one of the characters. `range` is like `U+0-FF, U+131`. */
export function isInRange(range: string, text: string): boolean {
    const ranges = [...range.matchAll(/U\+([\da-f]+)(?:-([\da-f]+))?/gi)].map(
        ([, from, to = from]) => [parseInt(from, 16), parseInt(to, 16)],
    )
    if (!ranges.length) return true
    return [...text].some((character) => {
        const code = character.codePointAt(0)!
        return ranges.some(([from, to]) => from <= code && code <= to)
    })
}

/** The font files of the site. Their addresses differ between the versions of the docs. */
function findFontFaces() {
    return [...document.styleSheets].flatMap((sheet) => {
        let rules: CSSRule[] = []
        try {
            rules = [...sheet.cssRules]
        } catch {
            // Of another site, so not one of ours
        }
        return rules
            .filter((rule) => rule instanceof CSSFontFaceRule)
            .map(({ style }) => ({
                family: style.getPropertyValue('font-family').replace(/["']/g, ''),
                isItalic: style.getPropertyValue('font-style') === 'italic',
                weight: style.getPropertyValue('font-weight'),
                range: style.getPropertyValue('unicode-range'),
                url: new URL(
                    /url\(["']?([^"')]+)/.exec(style.getPropertyValue('src'))?.[1] ?? '',
                    sheet.href ?? document.baseURI,
                ).href,
            }))
    })
}

/**
 * Returns the styles that bring our fonts into a picture, which sees neither the styles of the
 * page nor any other file. The browser has these files already.
 */
async function embedFonts(svg: SVGSVGElement): Promise<string> {
    const texts = [...svg.querySelectorAll('text')]
    const faces = findFontFaces().filter(({ family, isItalic, range }) => {
        if (isItalic || ![SITE_FONT, CODE_FONT].includes(family)) return false
        const own = texts.filter((text) =>
            (text.getAttribute('font-family') ?? svg.getAttribute('font-family'))!.startsWith(
                `"${family}"`,
            ),
        )
        return isInRange(range, own.map((text) => text.textContent).join(''))
    })
    const styles = await Promise.all(
        faces.map(async ({ family, weight, range, url }) => {
            const data = await readAsDataUrl(url)
            return `@font-face{font-family:"${family}";font-weight:${weight};${range && `unicode-range:${range};`}src:url(${data})}`
        }),
    )
    return styles.join('')
}

/** Reads what the picture of `svg` needs, before anybody asks for it. */
export async function loadFiles(svg: SVGSVGElement, logos: string[]) {
    await Promise.allSettled([embedFonts(svg), ...logos.map(readAsDataUrl)])
}

const createCanvas = (width: number, height: number) =>
    Object.assign(document.createElement('canvas'), { width, height })

/** Whether the picture shows our font, by what is right of the test's narrow letters. */
function hasSiteFont(image: HTMLImageElement): boolean {
    const context = createCanvas(TEST_FROM + TEST_WIDTH, TEST_HEIGHT).getContext('2d', {
        willReadFrequently: true,
    })!
    context.drawImage(image, 0, -HEIGHT)
    const isInked = (x: number, width: number) =>
        context
            .getImageData(x, 0, width, TEST_HEIGHT)
            .data.some((value, index) => index % 4 === 3 && value > 128)
    return isInked(0, TEST_WIDTH) && !isInked(TEST_FROM, TEST_WIDTH)
}

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time))

/**
 * Draws the element on a canvas, once the browser has read the fonts.
 *
 * @returns `null` if the picture would not have our font.
 */
async function draw(svg: SVGSVGElement, fonts?: string): Promise<HTMLCanvasElement | null> {
    if (fonts !== undefined) {
        const style = document.createElementNS(svg.namespaceURI, 'style')
        style.textContent = fonts
        const test = document.createElementNS(svg.namespaceURI, 'text')
        test.setAttribute('font-family', `"${SITE_FONT}", monospace`)
        test.setAttribute('font-size', '40')
        test.setAttribute('y', String(HEIGHT + 45))
        test.textContent = TEST_TEXT
        svg.prepend(style)
        svg.append(test)
    }
    svg.setAttribute('height', String(HEIGHT + TEST_HEIGHT))
    svg.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT + TEST_HEIGHT}`)

    const source = new XMLSerializer().serializeToString(svg)
    const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml' }))
    try {
        const image = new Image()
        image.src = url
        await image.decode()
        if (fonts !== undefined) {
            // WebKit draws the picture before it has read the fonts in it. The next time it is right.
            let isReady = hasSiteFont(image)
            for (const time of WAITS) {
                if (isReady) break
                await wait(time)
                isReady = hasSiteFont(image)
            }
            if (!isReady) return null
        }
        const canvas = createCanvas(WIDTH, HEIGHT)
        canvas.getContext('2d')!.drawImage(image, 0, 0)
        return canvas
    } finally {
        URL.revokeObjectURL(url)
    }
}

/**
 * Makes a PNG of the certificate, 1600 × 900. Nothing leaves the browser: it only reads the fonts
 * and the logo of the site.
 *
 * A browser that can't put our fonts into the picture gets one that is laid out in its own. So
 * does a page that shows it like that, because ours haven't loaded.
 */
export async function createCertificatePng(
    certificate: Certificate,
    style: CertificateStyle,
): Promise<Blob> {
    // Texts have no width without a place in the page
    const host = document.createElement('div')
    host.setAttribute('aria-hidden', 'true')
    host.style.cssText =
        'position: fixed; width: 0; height: 0; overflow: hidden; visibility: hidden'
    document.body.append(host)
    try {
        const logo = await readAsDataUrl(style.logo)
        const build = (hasSystemFonts: boolean) =>
            buildCertificate(host, certificate, { ...style, logo, hasSystemFonts })
        let canvas: HTMLCanvasElement | null = null
        if (!style.hasSystemFonts) {
            const svg = build(false)
            canvas = await draw(svg, await embedFonts(svg).catch(() => ''))
        }
        canvas ??= await draw(build(true))
        const blob = await new Promise<Blob | null>((resolve) => canvas!.toBlob(resolve))
        if (!blob) throw new Error('The browser made no picture')
        return blob
    } finally {
        host.remove()
    }
}
