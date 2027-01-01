import type { CssAdapter, CssPartStates } from '../src'

/**
 * A small adapter for two components, to show that an adapter can be written with what it gets. It
 * isn't meant for apps: it has few colors and no dark mode.
 */

const solid: Record<string, string> = {
    primary: 'border-transparent bg-teal-600 text-white',
    danger: 'border-transparent bg-red-600 text-white',
}
const outlined: Record<string, string> = {
    primary: 'border-teal-600 text-teal-700',
    danger: 'border-red-600 text-red-700',
}
const neutral = 'border-gray-300 bg-white text-gray-900'

const sizes: Record<string, string> = {
    small: 'h-8 text-xs',
    normal: 'h-10 text-base',
    medium: 'h-12 text-xl',
    large: 'h-14 text-2xl',
}

const getColor = ({ type = '', outlined: isOutlined }: CssPartStates['button']) =>
    (isOutlined ? outlined : solid)[type] ?? neutral

export const tailwindLikeAdapter: CssAdapter = ({ name, state }) => {
    switch (name) {
        case 'button':
            return [
                'inline-flex items-center border',
                sizes[state.size ?? 'normal'],
                getColor(state),
                state.rounded ? 'rounded-full' : 'rounded-md',
                state.expanded && 'w-full',
                state.loading && 'animate-pulse pointer-events-none',
            ]
        case 'input.control':
            return [
                'relative',
                state.expanded && 'grow',
                state.hasIconLeft && '[&>input]:ps-10',
                state.hasIconRight && '[&>input]:pe-10',
            ]
        case 'input':
            return [
                'block w-full border px-3',
                state.multiline ? 'min-h-24 py-2' : sizes[state.size ?? 'normal'],
                state.type === 'danger' ? 'border-red-600' : 'border-gray-400',
                state.rounded ? 'rounded-full' : 'rounded-md',
            ]
        case 'input.icon':
            return [
                'absolute top-0 flex h-full w-10 items-center justify-center',
                state.side === 'left' ? 'start-0' : 'end-0',
                state.clickable ? 'cursor-pointer' : 'pointer-events-none',
            ]
        case 'input.counter':
            return ['block text-end text-xs', !state.visible && 'invisible']
    }
}
