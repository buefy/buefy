declare module '*.scss'
declare module '*.css'
declare module '*.css?raw' {
    const css: string
    export default css
}
