// Code snippets used in the `Languages` component.

export const useLanguage = `
import Buefy from 'buefy'
import { french } from './french'

app.use(Buefy, {
    texts: french,
    defaultLocale: 'fr',
})`

export const someTexts = `
app.use(Buefy, {
    texts: {
        dialog: { confirm: 'Yes', cancel: 'No' },
        tree: { empty: 'No files' },
    },
})`

export const changeLanguage = `
<template>
    <div :key="language">
        <b-button @click="speak('fr')">Français</b-button>
        <b-button @click="speak('en')">English</b-button>
        <router-view />
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { englishTexts, useConfigComponent } from 'buefy'
import { french } from './french'

const config = useConfigComponent()
const language = ref('en')

function speak(name) {
    config.setOptions({
        texts: name === 'fr' ? french : englishTexts,
        defaultLocale: name,
    })
    document.documentElement.lang = name
    // Makes the components again, now in the new language
    language.value = name
}
</script>`
