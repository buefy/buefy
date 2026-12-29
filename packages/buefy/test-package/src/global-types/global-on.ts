import type { GlobalComponents } from 'vue'

export const hasBButton: 'BButton' extends keyof GlobalComponents ? true : false = true
export const hasBMenuList: 'BMenuList' extends keyof GlobalComponents ? true : false = true
export const hasBSkeleton: 'BSkeleton' extends keyof GlobalComponents ? true : false = true
export const hasBSnackbar: 'BSnackbar' extends keyof GlobalComponents ? true : false = false
export const hasBToast: 'BToast' extends keyof GlobalComponents ? true : false = false
