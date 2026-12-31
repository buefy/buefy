export const turnOn = `
    import Buefy, { buefyIcons } from 'buefy'

    app.use(Buefy, {
        // take only the ones that you checked
        defaultIdOnInput: true,
        defaultRenderOnOpen: true,
        defaultProgrammaticPromise: true,
        icons: buefyIcons,
    })
`

export const idOnInput = `
    <b-input id="email" class="signup-email" />

    <!-- Without the option -->
    <div id="email" class="control signup-email">
        <input type="text">
    </div>

    <!-- With defaultIdOnInput: true -->
    <div class="control signup-email">
        <input id="email" type="text">
    </div>
`

export const renderOnOpen = `
    <b-dropdown>
        <template #trigger>
            <b-button label="Actions" />
        </template>
        <b-dropdown-item>Edit</b-dropdown-item>
    </b-dropdown>

    <!-- Without the option: "Edit" is in the page, although the menu is closed -->
    <!-- With defaultRenderOnOpen: true: "Edit" is added when the menu first opens -->
`

export const promise = `
    // Without the option
    this.$buefy.dialog.confirm({
        message: 'Delete the file?',
        onConfirm: () => this.deleteFile(),
    })

    // With defaultProgrammaticPromise: true, in an async method
    const { result } = await this.$buefy.dialog.confirm({ message: 'Delete the file?' })
    if (result) this.deleteFile()
`

export const iconsWithout = `
    // Without the option, the arrows of a Pagination need an icon font
    import Buefy from 'buefy'
    import '@mdi/font/css/materialdesignicons.min.css'

    app.use(Buefy)
`

export const iconsWith = `
    // With buefyIcons, Buefy draws them as SVG
    import Buefy, { buefyIcons } from 'buefy'

    app.use(Buefy, { icons: buefyIcons })
`

export const compatFallthrough = `
    <b-input class="signup-email" />

    <!-- Without the option -->
    <div class="control signup-email">
        <input type="text" class="input">
    </div>

    <!-- With defaultCompatFallthrough: false -->
    <div class="control">
        <input type="text" class="input signup-email">
    </div>
`

export const nuxtOptions = `
    // nuxt.config.ts
    export default defineNuxtConfig({
        modules: ['@buefy/nuxt'],
        buefy: {
            options: {
                defaultIdOnInput: true,
                defaultRenderOnOpen: true,
                defaultProgrammaticPromise: true,
            },
        },
    })
`

export const nuxtAppConfig = `
    // app.config.ts
    import { buefyIcons } from 'buefy'

    export default defineAppConfig({
        buefy: {
            icons: buefyIcons,
        },
    })
`
