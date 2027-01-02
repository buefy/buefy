import sizes from './bundleSizes'

export interface HomeFeature {
    icon: string
    title: string
    description: string
}

const features: HomeFeature[] = [
    {
        icon: 'puzzle-outline',
        title: 'Vue 3 Native',
        description: 'Written for Vue 3, with a plugin or individual component imports.',
    },
    {
        icon: 'palette-outline',
        title: 'Bulma-Powered',
        description:
            'Inherits your entire Bulma theme. CSS variables, SCSS overrides — all supported.',
    },
    {
        icon: 'lightning-bolt-outline',
        title: 'Lightweight',
        description: `All components: ${sizes.script} of script and ${sizes.styles} of styles with gzip, Bulma included. Import only some of them for less script.`,
    },
    {
        icon: 'check-circle-outline',
        title: 'Accessible',
        description:
            'Many components include ARIA attributes, keyboard navigation, and focus management.',
    },
    {
        icon: 'responsive',
        title: 'Responsive',
        description:
            'Components adapt to mobile, tablet, and desktop, with native pickers on mobile.',
    },
    {
        icon: 'code-braces',
        title: 'TypeScript Ready',
        description:
            'Full TypeScript definitions included. Autocomplete and type safety out of the box.',
    },
]

export default features
