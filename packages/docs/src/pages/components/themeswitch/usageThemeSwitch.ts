// Kept in a separate file, so that Vite doesn't compile the code as project source

export const headScript = `
<script>
    try {
        var theme = localStorage.getItem('theme')
        if (['light', 'dark', 'ocean', 'night'].indexOf(theme) >= 0) {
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
    :root:not([data-theme]) .my-card {
        background-image: url('card-dark.png');
    }
}
`

export const themeSass = `
@use "bulma/sass/utilities/css-variables" as cv;
@use "bulma/sass/themes/light";
@use "bulma/sass/themes/dark";

@include cv.bulma-theme("ocean") {
    @include light.light-theme;
    @include cv.register-vars(
        (
            "scheme-h": 200,
            "scheme-s": 60%,
            "text-h": 200deg,
            "text-s": 40%,
            "primary-h": 200deg,
            "primary-s": 90%,
            "primary-l": 30%,
            "primary-invert-l": 100%,
        )
    );
}

@include cv.bulma-theme("night") {
    @include dark.dark-theme;
    @include cv.register-vars(
        (
            "scheme-h": 270,
            "scheme-s": 40%,
            "text-h": 270deg,
            "text-s": 30%,
            "primary-h": 300deg,
            "primary-s": 80%,
            "primary-l": 75%,
            "primary-invert-l": 10%,
        )
    );
}
`

export const themeCss = `
/* A light theme */
[data-theme='ocean'] {
    --bulma-white-on-scheme-l: 35%;
    --bulma-black-on-scheme-l: 4%;
    --bulma-light-on-scheme-l: 36%;
    --bulma-dark-on-scheme-l: 21%;
    --bulma-text-on-scheme-l: 29%;
    --bulma-primary-on-scheme-l: 21%;
    --bulma-link-on-scheme-l: 58%;
    --bulma-info-on-scheme-l: 25%;
    --bulma-success-on-scheme-l: 23%;
    --bulma-warning-on-scheme-l: 23%;
    --bulma-danger-on-scheme-l: 40%;
    --bulma-scheme-brightness: light;
    --bulma-scheme-main-l: 100%;
    --bulma-scheme-main-bis-l: 98%;
    --bulma-scheme-main-ter-l: 96%;
    --bulma-soft-l: 90%;
    --bulma-bold-l: 20%;
    --bulma-soft-invert-l: 20%;
    --bulma-bold-invert-l: 90%;
    --bulma-background-l: 96%;
    --bulma-border-weak-l: 93%;
    --bulma-border-l: 86%;
    --bulma-text-weak-l: 48%;
    --bulma-text-l: 29%;
    --bulma-text-strong-l: 21%;
    --bulma-text-title-l: 14%;
    --bulma-hover-background-l-delta: -5%;
    --bulma-active-background-l-delta: -10%;
    --bulma-hover-border-l-delta: -10%;
    --bulma-active-border-l-delta: -20%;
    --bulma-hover-color-l-delta: -5%;
    --bulma-active-color-l-delta: -10%;
    --bulma-shadow-h: 221deg;
    --bulma-shadow-s: 14%;
    --bulma-shadow-l: 4%;

    /* Your colors */
    --bulma-scheme-h: 200;
    --bulma-scheme-s: 60%;
    --bulma-text-h: 200deg;
    --bulma-text-s: 40%;
    --bulma-primary-h: 200deg;
    --bulma-primary-s: 90%;
    --bulma-primary-l: 30%;
    --bulma-primary-invert-l: 100%;
}

/* A dark theme */
[data-theme='night'] {
    --bulma-white-on-scheme-l: 100%;
    --bulma-black-on-scheme-l: -51%;
    --bulma-light-on-scheme-l: 96%;
    --bulma-dark-on-scheme-l: 56%;
    --bulma-text-on-scheme-l: 54%;
    --bulma-primary-on-scheme-l: 41%;
    --bulma-link-on-scheme-l: 73%;
    --bulma-info-on-scheme-l: 70%;
    --bulma-success-on-scheme-l: 53%;
    --bulma-warning-on-scheme-l: 53%;
    --bulma-danger-on-scheme-l: 70%;
    --bulma-scheme-brightness: dark;
    --bulma-scheme-main-l: 9%;
    --bulma-scheme-main-bis-l: 11%;
    --bulma-scheme-main-ter-l: 13%;
    --bulma-soft-l: 20%;
    --bulma-bold-l: 90%;
    --bulma-soft-invert-l: 90%;
    --bulma-bold-invert-l: 20%;
    --bulma-background-l: 14%;
    --bulma-border-weak-l: 21%;
    --bulma-border-l: 24%;
    --bulma-text-weak-l: 53%;
    --bulma-text-l: 71%;
    --bulma-text-strong-l: 93%;
    --bulma-text-title-l: 100%;
    --bulma-hover-background-l-delta: 5%;
    --bulma-active-background-l-delta: 10%;
    --bulma-hover-border-l-delta: 10%;
    --bulma-active-border-l-delta: 20%;
    --bulma-hover-color-l-delta: 5%;
    --bulma-active-color-l-delta: 10%;
    --bulma-shadow-h: 0deg;
    --bulma-shadow-s: 0%;
    --bulma-shadow-l: 100%;

    /* Your colors */
    --bulma-scheme-h: 270;
    --bulma-scheme-s: 40%;
    --bulma-text-h: 270deg;
    --bulma-text-s: 30%;
    --bulma-primary-h: 300deg;
    --bulma-primary-s: 80%;
    --bulma-primary-l: 75%;
    --bulma-primary-invert-l: 10%;
}
`
