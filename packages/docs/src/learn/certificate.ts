/**
 * Builds the certificate of completion as an SVG element. The page shows it, and
 * `certificatePng.ts` makes the picture to save from it.
 *
 * Every text goes in through `textContent`. The name is whatever somebody types, so nothing here
 * may read a string as markup.
 */

import { areas } from '@/data/learn'
import type { LearnTrack } from '@/data/learn'

const NAMESPACE = 'http://www.w3.org/2000/svg'
/** 16 : 9, which social networks and chat apps show without cutting. */
export const WIDTH = 1600
export const HEIGHT = 900
export const SITE_FONT = 'DM Sans'
export const CODE_FONT = 'JetBrains Mono'

const SYSTEM_FONTS = 'system-ui, "Segoe UI", "Noto Sans", "Helvetica Neue", Arial, sans-serif'
const MAX_NAME_LENGTH = 60
/** Edges of the two halves: the reader at the left, a lesson at the right. */
const LEFT = 96
const LEFT_WIDTH = 624
const MIDDLE = WIDTH / 2
const RIGHT = 856
const RIGHT_WIDTH = 648
const END = RIGHT + RIGHT_WIDTH

/**
 * What the two files of DM Sans can draw. A name with any other character is set whole in a font
 * of the system, because two fonts in one name look broken.
 */
const IN_SITE_FONT =
    /^[ -~\u00A0-\u0107\u010A-\u011B\u011E-\u0123\u0126-\u0133\u0136\u0137\u0139-\u0148\u014A-\u015B\u015E-\u0165\u0168-\u017E\u018F\u0192\u01FC\u01FD\u0218-\u021B\u0259\u1E80-\u1E85\u1E9E\u1EF2\u1EF3\u2013\u2014\u2018-\u201A\u201C-\u201E\u2022\u2026\u2039\u203A]*$/

/** The colors of a lesson, and of the bar at the top of the site. */
const LOOKS = {
    light: {
        sheet: '#ffffff',
        bar: '#6a4bce',
        barText: '#ffffff',
        text: '#1f1b2e',
        muted: '#5f5a6b',
        accent: '#5c3dc7',
        line: '#d9d5e8',
        code: '#f6f6fa',
        tag: '#a22a5e',
        attribute: '#8a3f24',
        string: '#136565',
        success: '#257953',
        onSuccess: '#ffffff',
    },
    dark: {
        sheet: '#15171c',
        bar: '#1f2128',
        barText: '#b8a4f2',
        text: '#f2f0fa',
        muted: '#b4b0c4',
        accent: '#b8a4f2',
        line: '#3a3c4a',
        code: '#101216',
        tag: '#ff8fb8',
        attribute: '#f0a67e',
        string: '#6fd3c8',
        success: '#5fd6a0',
        onSuccess: '#101216',
    },
}
export type CertificateLook = keyof typeof LOOKS

/** A list with a heading. */
export interface Group {
    name: string
    items: string[]
}

/** What was built: in one track, or in all of them by area. */
export type CertificateContent = { builds: string; covers: string[] } | { areas: Group[] }

export interface Certificate {
    /** As typed. It can be empty. */
    name: string
    lessonCount: number
    /** Of the track. Missing for all of Learn. */
    track?: string
    content: CertificateContent
    /** Such as `27 December 2026`. */
    date: string
    /** Of Buefy, such as `3.5`. */
    version: string
}

export interface CertificateStyle {
    look: CertificateLook
    /** Address of the white logo. */
    logo: string
    /** Sets everything in fonts of the system, while ours are missing. */
    hasSystemFonts?: boolean
}

const TITLE = 'Certificate of completion'
const NOTE = 'A keepsake made in the reader’s own browser. Not an exam, not a qualification.'

/** Splits a text where people see characters, so that no emoji or syllable is cut in half. */
function splitCharacters(text: string): string[] {
    if (!('Segmenter' in Intl)) return [...text]
    const segments = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)
    return Array.from(segments, ({ segment }) => segment)
}

/**
 * Takes out what has no place in a name: control characters, characters without a width, and
 * those that change the direction of the text around them. The two that join letters stay,
 * because Persian and some emoji need them. Nothing is left that XML forbids, such as half an
 * emoji or U+FFFF, which would make the picture unreadable.
 */
export function cleanName(name: string): string {
    const text = name
        .replace(/\s+/g, ' ')
        .replace(/(?![\u200C\u200D])[\p{Cc}\p{Cf}\p{Cs}\uFFFE\uFFFF]/gu, '')
        .replace(/ +/g, ' ')
        .trim()
        // Last, because Firefox makes a character of half an emoji here
        .normalize('NFC')
    return splitCharacters(text).slice(0, MAX_NAME_LENGTH).join('').trim()
}

/** Groups what was built in these tracks by area. */
export function groupByArea(tracks: Pick<LearnTrack, 'area' | 'short'>[]) {
    return Object.entries(areas)
        .map(([id, name]) => ({
            name,
            items: tracks.filter(({ area }) => area === id).map(({ short }) => short),
        }))
        .filter(({ items }) => items.length)
}

/** Such as "all 5 lessons of", or "all 50 lessons in 10 tracks of". */
function countLessons({ lessonCount, content }: Certificate): string {
    const trackCount = 'areas' in content && content.areas.flatMap(({ items }) => items).length
    return `all ${lessonCount} lessons ${trackCount ? `in ${trackCount} tracks ` : ''}of`
}

/** All that the certificate says, for people who don't see it. */
export function describeCertificate(certificate: Certificate): string {
    const { track, content, date, version } = certificate
    const name = cleanName(certificate.name)
    const what = `${countLessons(certificate)} ${track ? `the track “${track}”` : 'Learn Buefy'}`
    const built =
        'areas' in content
            ? content.areas.map(({ name, items }) => `${name}: ${items.join(', ')}.`).join(' ')
            : `Built: ${content.builds}. The lessons covered: ${content.covers.join(', ')}.`
    return `Buefy certificate of completion. ${name ? `${name} worked` : 'Worked'} through ${what}. ${built} ${date}, Buefy ${version}. ${NOTE}`
}

function createElement<K extends keyof SVGElementTagNameMap>(
    name: K,
    attributes: Record<string, string | number> = {},
    text?: string,
) {
    const element = document.createElementNS(NAMESPACE, name)
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value))
    if (text !== undefined) element.textContent = text
    return element
}

type Colors = (typeof LOOKS)['light']
type Attributes = Record<string, string | number>

/**
 * Our font has wider letters for small sizes. Firefox goes by the size on the screen there, so a
 * small picture would have other widths than the PNG.
 */
function setSize(text: SVGTextElement, size: number) {
    text.setAttribute('font-size', String(size))
    text.style.setProperty('font-variation-settings', `'opsz' ${Math.min(size, 40)}`)
}

/** The font is that of the whole picture, unless `attributes` has another one. */
const createText = (
    text: string,
    [x, y]: [x: number, y: number],
    size: number,
    fill: string,
    attributes?: Attributes,
) => {
    const element = createElement('text', { x, y, fill, ...attributes }, text)
    setSize(element, size)
    return element
}
const BOLD = { 'font-weight': 700 }

/** Makes a text smaller until it fits. Only an element that is in the page knows how wide it is. */
function shrink(text: SVGTextElement, width: number, minSize: number) {
    let size = Number(text.getAttribute('font-size'))
    while (text.getComputedTextLength() > width && size > minSize) {
        setSize(text, --size)
    }
}

/** Breaks a text between words, with the font of `element`. A long word can still be too wide. */
function wrap(element: SVGTextElement, text: string, width: number): string[] {
    const lines: string[] = []
    for (const word of text.split(' ')) {
        const longer = [...lines.slice(-1), word].join(' ')
        element.textContent = longer
        if (lines.length && element.getComputedTextLength() <= width) lines.splice(-1, 1, longer)
        else lines.push(word)
    }
    return lines
}

/**
 * Finds the largest size for the name: in one line while that is large, and then in two. A name
 * that is still too long loses its end.
 */
function fitName(element: SVGTextElement, name: string): string[] {
    let lines: string[] = []
    const fits = (text: string, maxLines: number) => {
        lines = wrap(element, text, LEFT_WIDTH)
        return (
            lines.length <= maxLines &&
            lines.every((line) => {
                element.textContent = line
                return element.getComputedTextLength() <= LEFT_WIDTH
            })
        )
    }
    for (let size = Number(element.getAttribute('font-size')); size >= 36; size -= 4) {
        setSize(element, size)
        if (fits(name, size > 60 ? 1 : 2)) return lines
    }
    const characters = splitCharacters(name)
    do characters.pop()
    while (!fits(`${characters.join('').trimEnd()}…`, 2) && characters.length)
    return lines
}

/** Draws the name in one or two lines. The last one is always at the same place. */
function drawName(svg: SVGElement, name: string, font: string, colors: Colors) {
    const isInSiteFont = IN_SITE_FONT.test(name)
    // Other scripts can reach further down, such as Arabic and Tibetan
    const [y, size, lineHeight] = isInSiteFont ? [322, 96, 1.1] : [296, 72, 1.3]
    const element = createText('', [LEFT, y], size, colors.text, {
        ...BOLD,
        class: 'certificate-name',
        'font-family': isInSiteFont ? font : SYSTEM_FONTS,
        // It would pull apart scripts whose letters are joined
        'letter-spacing': isInSiteFont ? '-0.016em' : 0,
        // The name alone decides its direction
        style: 'unicode-bidi: plaintext',
    })
    svg.append(element)
    const lines = fitName(element, name)
    element.textContent = lines.pop()!
    for (const line of lines) {
        const first = element.cloneNode() as SVGTextElement
        first.setAttribute('y', String(y - Number(element.getAttribute('font-size')) * lineHeight))
        first.textContent = line
        element.before(first)
    }
}

/** A line of a list with a ticked box, like the checks at the end of a lesson. */
function createItem(text: string, [x, y]: [number, number], size: number, colors: Colors) {
    const item = createElement('g', { transform: `translate(${x} ${y}) scale(${size / 30})` })
    item.append(
        createElement('rect', { y: -26, width: 32, height: 32, rx: 6, fill: colors.success }),
        createElement('path', {
            d: 'M7 -10l7 7 12-14',
            fill: 'none',
            stroke: colors.onSuccess,
            'stroke-width': 4,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
        }),
        createText(text, [52, 0], 30, colors.text),
    )
    return item
}

const HEADING_SPACE = 1.2
const GROUP_SPACE = 1.4
/** Height of a column from its first line to its last, in lines. */
const heightOf = (groups: Group[]) =>
    groups.reduce((sum, { items }) => sum + HEADING_SPACE + items.length - 1, 0) +
    (groups.length - 1) * GROUP_SPACE

/** Puts the groups into one column, or into two when they can be larger then. */
export function findColumns(groups: Group[]): Group[][] {
    const ways = groups.map((_, index) =>
        index ? [groups.slice(0, index), groups.slice(index)] : [groups],
    )
    // Up to this height, one column has the largest size already
    const worst = (columns: Group[][]) => Math.max(4.6, ...columns.map(heightOf))
    return ways.reduce((best, way) => (worst(way) < worst(best) ? way : best))
}

/** Draws the lists in the result, down to 738. */
function drawGroups(svg: SVGElement, groups: Group[], colors: Colors) {
    const columns = findColumns(groups)
    const lineHeight = Math.min(56, 297 / (Math.max(...columns.map(heightOf)) + 0.7))
    const columnWidth = (RIGHT_WIDTH + 24) / columns.length - 24

    // As large as the lines allow, and then as the longest text does
    const measure = createText('', [0, 0], 30, colors.text)
    svg.append(measure)
    const widths = groups.flatMap(({ items }) =>
        items.map((item) => {
            measure.textContent = item
            return 52 + measure.getComputedTextLength()
        }),
    )
    measure.remove()
    const size = 30 * Math.min(1, lineHeight / 43, columnWidth / Math.max(...widths))

    for (const [index, column] of columns.entries()) {
        const x = RIGHT + index * (columnWidth + 24)
        // Smaller texts start higher, to keep their distance to the bar
        let y = 441 + lineHeight * 0.7
        for (const { name, items } of column) {
            const headingSize = Math.min(size, 24)
            svg.append(createText(name, [x, y], headingSize, colors.text, BOLD))
            y += HEADING_SPACE * lineHeight
            for (const item of items) {
                svg.append(createItem(item, [x, y], size, colors))
                y += lineHeight
            }
            y += (GROUP_SPACE - 1) * lineHeight
        }
    }
}

/** The line of code that draws the bar in the result, in the colors of the editor. */
function createCode(font: string, colors: Colors) {
    const code = createText('', [RIGHT, 242], 24, colors.text, { 'font-family': font })
    const { tag, attribute, string } = colors
    const parts = [
        ['<b-progress', tag],
        [' :value', attribute],
        ['=', colors.text],
        ['"100"', string],
        [' type', attribute],
        ['=', colors.text],
        ['"is-success"', string],
        [' />', tag],
    ]
    code.append(...parts.map(([text, fill]) => createElement('tspan', { fill }, text)))
    return code
}

/**
 * Builds the certificate in `host`, in place of what is there. `host` has to be in the page and
 * its fonts have to be loaded, because the texts are measured.
 *
 * It looks like a lesson: at the right are the code and its result, a full bar. The checks of the
 * lessons are there too, all ticked.
 */
export function buildCertificate(
    host: Element,
    certificate: Certificate,
    { look, logo, hasSystemFonts }: CertificateStyle,
): SVGSVGElement {
    const colors = LOOKS[look]
    const font = hasSystemFonts ? SYSTEM_FONTS : `"${SITE_FONT}", ${SYSTEM_FONTS}`
    const codeFont = hasSystemFonts ? 'monospace' : `"${CODE_FONT}", monospace`
    const { track, content, date, version } = certificate
    const name = cleanName(certificate.name)

    const svg = createElement('svg', {
        viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
        width: WIDTH,
        height: HEIGHT,
        role: 'img',
        'font-family': font,
        'aria-labelledby': 'certificate-title',
        'aria-describedby': 'certificate-description',
    })
    host.replaceChildren(svg)
    const rect = (x: number, y: number, width: number, height: number, fill: string, rx = 0) =>
        createElement('rect', { x, y, width, height, fill, rx })
    const end = { 'text-anchor': 'end' }

    const count = createText(
        `${name ? 'worked' : 'Worked'} through ${countLessons(certificate)}`,
        [LEFT, 390],
        30,
        colors.muted,
    )
    const title = createText(track ?? 'Learn Buefy', [LEFT, 462], 56, colors.accent, {
        ...BOLD,
        'letter-spacing': '-0.014em',
    })
    const code = createCode(codeFont, colors)
    const footer = createText(date, [LEFT, 826], 26, colors.text)
    footer.append(createElement('tspan', { dx: 32 }, `Buefy ${version}`))
    svg.append(
        createElement('title', { id: 'certificate-title' }, TITLE),
        createElement('desc', { id: 'certificate-description' }, describeCertificate(certificate)),
        rect(0, 0, WIDTH, HEIGHT, colors.sheet),
        rect(0, 0, WIDTH, 112, colors.bar),
        createElement('image', { href: logo, x: LEFT, y: 28, width: 143, height: 56 }),
        createText(TITLE, [END, 68], 30, colors.barText, { ...end, 'font-weight': 600 }),
        count,
        title,

        rect(MIDDLE, 112, MIDDLE, 188, colors.code),
        rect(MIDDLE, 112, 1, 660, colors.line),
        rect(MIDDLE, 300, MIDDLE, 1, colors.line),
        createText('Certificate.vue', [RIGHT, 172], 22, colors.muted),
        code,
        createText('Result', [RIGHT, 356], 22, colors.muted),
        rect(RIGHT, 384, RIGHT_WIDTH, 24, colors.success, 12),

        rect(0, 772, WIDTH, 1, colors.line),
        footer,
        createText('buefy.org/learn', [END, 826], 26, colors.accent, { ...end, ...BOLD }),
        createText(NOTE, [LEFT, 866], 20, colors.muted),
    )
    drawName(svg, name || 'Done!', font, colors)
    shrink(count, LEFT_WIDTH, 20)
    shrink(title, LEFT_WIDTH, 36)
    // As wide as the bar, or a fraction of a pixel wider
    shrink(code, RIGHT_WIDTH + 1, 18)

    if ('areas' in content) {
        drawGroups(svg, content.areas, colors)
        return svg
    }
    drawGroups(svg, [{ name: 'The lessons covered', items: content.covers }], colors)
    const built = createText('', [LEFT, 556], 28, colors.text)
    svg.append(built)
    // Less than the whole width, because the first word gets wider
    const [first, ...others] = wrap(built, `Built: ${content.builds}`, LEFT_WIDTH - 40)
    built.textContent = first.slice('Built:'.length)
    built.prepend(createElement('tspan', BOLD, 'Built:'))
    for (const [index, line] of others.entries()) {
        svg.append(createText(line, [LEFT, 596 + index * 40], 28, colors.text))
    }
    return svg
}
