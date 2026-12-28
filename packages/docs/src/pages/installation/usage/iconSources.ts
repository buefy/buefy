// Code snippets used in the `IconSources` component.

export const withoutFont = `
import Buefy, { buefyIcons } from 'buefy'

app.use(Buefy, { icons: buefyIcons })`

export const otherLibrary = `
import Buefy, { buefyIcons, componentIcons } from 'buefy'
import { ChevronLeft, ChevronRight, House, Search, X } from '@lucide/vue'

app.use(Buefy, {
    icons: [
        componentIcons(
            {
                // the names that your templates use
                home: House,
                magnify: Search,
                // icons of Buefy, by what they mean
                close: X,
                previous: ChevronLeft,
                next: ChevronRight,
            },
            // Lucide draws with lines
            { stroke: true },
        ),
        // for the icons of Buefy that are not in the list
        buefyIcons,
    ],
})`

export const templatesStay = `
<b-button icon-left="home">Home</b-button>
<b-input icon="magnify" />
<b-pagination :total="60" />`

export const paths = `
import Buefy, { buefyIcons, pathIcons } from 'buefy'
import { mdiAccount, mdiHome } from '@mdi/js'

app.use(Buefy, {
    icons: [pathIcons({ home: mdiHome, account: mdiAccount }), buefyIcons],
})`

export const ownAdapter = `
// request: { name, meaning, alias, pack, size }
const myIcons = (request) => {
    if (request.name === 'logo') {
        return { component: MyLogo }
    }
    // not mine: the next adapter is asked, and at the end the icon font
    return null
}

app.use(Buefy, { icons: [myIcons, buefyIcons] })`

export const several = `
app.use(Buefy, {
    icons: [
        // one icon of Buefy replaced
        ({ meaning }) => (meaning === 'close' ? { path: 'M4,5.4L5.4,4L20,18.6L18.6,20ZM18.6,4L20,5.4L5.4,20L4,18.6Z' } : null),
        // one source only for its pack: <b-icon pack="brand" icon="logo" />
        (request) => (request.pack === 'brand' ? brandIcons(request) : null),
        lucideIcons,
        buefyIcons,
    ],
})`

export const atRunTime = `
import { shallowRef } from 'vue'

const source = shallowRef(lucideIcons)

app.use(Buefy, { icons: (request) => source.value(request) })

// later: every icon on the page changes
source.value = phosphorIcons`

export const meaningProp = `
<!-- the close icon of whatever source the app uses -->
<b-icon meaning="close" />`

export const accessibleName = `
<b-icon icon="alert" role="img" aria-label="Warning" />`

export const recipeFontAwesome = `
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faAngleLeft, faAngleRight, faHouse, faXmark } from '@fortawesome/free-solid-svg-icons'

const icons = { home: faHouse, close: faXmark, previous: faAngleLeft, next: faAngleRight }

// no library.add(), and only these icons are in the bundle
const fontAwesomeIcons = ({ name, meaning }) => {
    const icon = icons[name] ?? icons[meaning]
    return icon ? { component: FontAwesomeIcon, props: { icon } } : null
}

app.use(Buefy, { icons: [fontAwesomeIcons, buefyIcons] })`

export const recipeTabler = `
import { IconChevronLeft, IconChevronRight, IconHome, IconX } from '@tabler/icons-vue'

const tablerIcons = componentIcons(
    { home: IconHome, close: IconX, previous: IconChevronLeft, next: IconChevronRight },
    { stroke: true },
)`

export const recipeHeroicons = `
import { ChevronLeftIcon, ChevronRightIcon, HomeIcon, XMarkIcon } from '@heroicons/vue/24/outline'

const heroIcons = componentIcons(
    { home: HomeIcon, close: XMarkIcon, previous: ChevronLeftIcon, next: ChevronRightIcon },
    // the outline icons are drawn with lines
    { stroke: true },
)`

export const recipePhosphor = `
import { PhCaretLeft, PhCaretRight, PhHouse, PhX } from '@phosphor-icons/vue'

const phosphorIcons = componentIcons(
    { home: PhHouse, close: PhX, previous: PhCaretLeft, next: PhCaretRight },
    { props: { weight: 'duotone' } },
)`

export const recipeIconify = `
import { Icon } from '@iconify/vue'

const meanings = { close: 'lucide:x', previous: 'lucide:chevron-left', next: 'lucide:chevron-right' }

// <b-icon icon="home" pack="lucide" /> or <b-icon icon="lucide:home" />
const iconifyIcons = ({ name, meaning, pack }) => {
    const icon = (meaning && meanings[meaning]) || (pack ? pack + ':' + name : name)
    // stroke: Iconify's icons bring their own fill and lines
    return icon.includes(':') ? { component: Icon, props: { icon }, stroke: true } : null
}

app.use(Buefy, { icons: [iconifyIcons, buefyIcons] })`

export const recipeNuxtIcon = `
const meanings = { close: 'lucide:x', previous: 'lucide:chevron-left', next: 'lucide:chevron-right' }

// @nuxt/icon registers the component "Icon", so its name is enough
const nuxtIcons = ({ name, meaning }) => {
    const icon = (meaning && meanings[meaning]) || (name.includes(':') ? name : null)
    return icon ? { component: 'Icon', props: { name: icon }, stroke: true } : null
}`

export const recipeSprite = `
// icons.svg has one <symbol id="..."> for each of these
const symbols = ['home', 'close', 'previous', 'next']

const spriteIcons = ({ name, meaning }) => {
    const id = symbols.find((each) => each === name || each === meaning)
    // without the check it would answer for every icon, and no later adapter would be asked
    return id ? { use: '/icons.svg#' + id } : null
}

app.use(Buefy, { icons: [spriteIcons, buefyIcons] })`

export const recipeOwnSvg = `
// with vite-svg-loader, or any other loader that makes components of SVG files
import Logo from './logo.svg?component'
import IconHome from '~icons/mdi/home' // unplugin-icons

const myIcons = componentIcons({ logo: Logo, home: IconHome })`

export const recipeLigatures = `
// A font that draws a word as an icon, such as Material Symbols. The words are the ones of the
// font, so each name and meaning that you use needs one.
const words = { home: 'home', close: 'close', previous: 'chevron_left', next: 'chevron_right' }

const symbolIcons = ({ name, meaning }) => {
    const text = words[name] ?? words[meaning]
    // without a word, the font would show the name as text
    return text ? { class: 'material-symbols-outlined', text } : null
}

app.use(Buefy, { icons: [symbolIcons, buefyIcons] })`
