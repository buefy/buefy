// jsdom has no `matchMedia`, which the themes ask for as soon as they load. Some tests run in Node.
if (typeof window !== 'undefined') {
    window.matchMedia ??= () => new EventTarget() as MediaQueryList
}
