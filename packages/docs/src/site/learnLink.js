// Adds "Learn" to the menu of docs that were frozen before Learn existed. The site build puts
// this script on the pages at the root (see `addLearnLink()` in assemble.ts). It runs in the
// browser as it is, because it can't be part of a bundle that was built long ago.
;(() => {
    const menu = '.docs-navbar .navbar-end'
    const { learn } = document.currentScript.dataset

    function addLink() {
        const documentation = document.querySelector(`${menu} > a[href="/documentation"]`)
        if (!documentation || document.querySelector(`${menu} > a[href="${learn}"]`)) return
        const link = document.createElement('a')
        link.className = 'navbar-item'
        link.href = learn
        link.textContent = 'Learn'
        documentation.after(link)
    }

    addLink()
    // The app draws its menu after the page has loaded, and again on the way to another page.
    // That removes the link, so this never stops watching.
    new MutationObserver(addLink).observe(document.body, { childList: true, subtree: true })
})()
