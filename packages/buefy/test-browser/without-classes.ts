import { expect, onTestFinished } from 'vitest'

/** Buefy's own names, those of this folder, and the ones that Vue adds during a transition. */
const KEPT = /^(b|test)-|-(enter|leave)-(from|active|to)$/

/**
 * Takes all class names off the page that another look could replace, until the end of the test.
 *
 * @remarks
 * Call it before mounting. It changes how the browser sets a class, because a script that runs while
 * a component mounts would still find a class that is only removed afterwards.
 *
 * @param keep - More names to keep, for what a test checks.
 */
export function removeClasses(keep: string[] = []) {
    const isKept = (name: string) => KEPT.test(name) || keep.includes(name)
    const filter = (names: string) => names.split(/\s+/).filter(isKept).join(' ')

    const element = Element.prototype
    const tokens = DOMTokenList.prototype
    const className = Object.getOwnPropertyDescriptor(element, 'className')!
    const { setAttribute } = element
    const { add, toggle } = tokens
    Object.defineProperty(element, 'className', {
        ...className,
        set(value: string) {
            className.set!.call(this, filter(String(value)))
        },
    })
    element.setAttribute = function (name, value) {
        setAttribute.call(this, name, name === 'class' ? filter(String(value)) : value)
    }
    tokens.add = function (...names) {
        add.apply(this, names.filter(isKept))
    }
    tokens.toggle = function (name, force) {
        return isKept(name) ? toggle.call(this, name, force) : false
    }
    onTestFinished(() => {
        const left = Array.from(document.querySelectorAll('body [class]'), ({ classList }) => [
            ...classList,
        ])
        Object.defineProperty(element, 'className', className)
        Object.assign(element, { setAttribute })
        Object.assign(tokens, { add, toggle })
        expect(left.flat().filter((name) => !isKept(name))).toEqual([])
    })
}

/** Adds the layout that a test needs, which comes with the classes otherwise. */
export function addStyle(css: string) {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    onTestFinished(() => style.remove())
}
