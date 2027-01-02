import type { Root } from 'postcss'

/** Takes out the colors that Bulma repeats for light mode, and throws if it doesn't find them. */
export function mergeLightColors(root: Root): Root
