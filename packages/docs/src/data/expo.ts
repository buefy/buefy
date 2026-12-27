import expo from './expo.json'

// Not `new URL(…, import.meta.url)`: Vite leaves that alone when it prerenders the pages
const images = import.meta.glob<string>('../assets/expo/*', {
    eager: true,
    import: 'default',
    query: '?url',
})

export interface ExpoInfo {
    title: string
    date: string
    /** A WebP file in `assets/expo`, 1000 pixels wide: the widest card is about 700 pixels. */
    img: string
    url: string
    featured?: boolean
    description?: string
    tags?: string[]
}

export const expoImage = ({ img }: ExpoInfo) => images[`../assets/expo/${img}`]

export default expo as ExpoInfo[]
