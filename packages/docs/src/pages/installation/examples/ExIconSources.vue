<template>
    <section>
        <b-field label="Where the icons come from">
            <b-radio-button v-model="source" native-value="font">The icon font</b-radio-button>
            <b-radio-button v-model="source" native-value="adapters">
                <code>pathIcons</code> and <code>buefyIcons</code>
            </b-radio-button>
        </b-field>
        <div ref="host" />
    </section>
</template>

<script setup lang="ts">
import { createApp, onBeforeUnmount, onMounted, ref } from 'vue'
import type { App } from 'vue'
import { BField, BRadioButton, buefyIcons, BuefyOptions, pathIcons } from 'buefy'
import type { IconAdapter } from 'buefy'

import IconSourcesPage from './IconSourcesPage.vue'

const source = ref('adapters')
const host = ref<HTMLElement>()

// the icon of the app, as a path
const myIcons = pathIcons({ home: 'M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z' })

// It reads `source`, so the icons follow the buttons above. `null` means "not mine".
const first: IconAdapter = (request) => (source.value === 'adapters' ? myIcons(request) : null)
const last: IconAdapter = (request) => (source.value === 'adapters' ? buefyIcons(request) : null)

// The option belongs to an app, so the example is a small app of its own.
let app: App | undefined
onMounted(() => {
    app = createExample()
    app.mount(host.value!)
})
onBeforeUnmount(() => app?.unmount())

function createExample() {
    return createApp(IconSourcesPage).use(BuefyOptions, { icons: [first, last] })
}
</script>
