import type { GlobalComponents } from 'vue'
import { BButton } from 'buefy'

// Without `buefy/global`, Buefy does not augment Vue's GlobalComponents.
export const hasBButton: 'BButton' extends keyof GlobalComponents ? true : false = false
export const button = BButton
