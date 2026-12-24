// Kept in a separate file, so that Vite doesn't compile the code as project source

export const headScript = `
<script>
    try {
        var theme = localStorage.getItem('theme')
        if (theme === 'light' || theme === 'dark') {
            document.documentElement.setAttribute('data-theme', theme)
        }
    } catch (e) {
        // Storage is blocked: follow the system
    }
</script>
`

export const ownCss = `
.my-card {
    /* Bulma's variables change with the theme */
    background-color: var(--bulma-scheme-main);
    color: var(--bulma-text);
}

/* Other values need both rules */
[data-theme='dark'] .my-card {
    background-image: url('card-dark.png');
}
@media (prefers-color-scheme: dark) {
    :root:not([data-theme='light']) .my-card {
        background-image: url('card-dark.png');
    }
}
`
