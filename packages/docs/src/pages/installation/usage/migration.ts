// Code of the Migrating from Vue 2 guide.
// Kept in a separate file, so that Vite doesn't compile the code as project source

export const nextInstall = `
npm uninstall @ntohq/buefy-next bulma
npm install buefy@latest
`

export const nextBefore = `
import Buefy, { ToastProgrammatic } from '@ntohq/buefy-next'
import '@ntohq/buefy-next/dist/buefy.css'
`

export const nextAfter = `
import Buefy, { ToastProgrammatic } from 'buefy'
import 'buefy/dist/css/buefy.css'
`

export const prepare = `npm install buefy@vue2`

export const install = `npm install vue@3 buefy@latest`

export const search = `
grep -rnE '\\.sync|\\.native|slot-scope|slot=' src
grep -rnE 'buefy/dist/buefy|nuxt-buefy|Programmatic|parent:|\\$parent\\.close' src
grep -rnE '<b-[a-z-]+[^>]* (:value|@input|:active|:open|:current)' src
`

export const mainBefore = `
import Vue from 'vue'
import Buefy from 'buefy'
import 'buefy/dist/buefy.css'

import App from './App.vue'

Vue.use(Buefy, { defaultIconPack: 'fas' })

new Vue({ render: (h) => h(App) }).$mount('#app')
`

export const mainAfter = `
import { createApp } from 'vue'
import Buefy from 'buefy'
import 'buefy/dist/css/buefy.css'

import App from './App.vue'

const app = createApp(App)
app.use(Buefy, { defaultIconPack: 'fas' })
app.mount('#app')
`

export const bindingBefore = `
<b-input :value="name" @input="onName" />
<b-modal :active.sync="isOpen">...</b-modal>
<b-sidebar :open.sync="isOpen">...</b-sidebar>
<b-pagination :current.sync="page" :total="200" />
<b-table :data="rows" :selected.sync="row" :current-page.sync="page" />
`

export const bindingAfter = `
<b-input :model-value="name" @update:model-value="onName" />
<b-modal v-model="isOpen">...</b-modal>
<b-sidebar v-model="isOpen">...</b-sidebar>
<b-pagination v-model="page" :total="200" />
<b-table :data="rows" v-model:selected="row" v-model:current-page="page" />
`

export const programmaticBefore = `
import { ToastProgrammatic as Toast } from 'buefy'

Toast.open('Saved')
`

export const programmaticAfter = `
// In a component with the Options API: no change
this.$buefy.toast.open('Saved')

// In <script setup>
import { useToast } from 'buefy'

const toast = useToast()
toast.open('Saved')

// Outside components, such as in a store or a router guard.
// \`app\` is what createApp() returned
import { ToastProgrammatic } from 'buefy'

const toast = new ToastProgrammatic(app)
toast.open('Saved')
`

export const modalBefore = `
this.$buefy.modal.open({
    parent: this,
    component: EditUser,
})

// In EditUser.vue
this.$parent.close()
`

export const modalAfter = `
this.$buefy.modal.open({
    component: EditUser,
})

// In EditUser.vue, with \`emits: ['close']\`
this.$emit('close')
`

export const order = `
<b-carousel v-model="activeSlide">
    <b-carousel-item v-for="(slide, index) in slides" :key="slide.id" :order="index">
        {{ slide.title }}
    </b-carousel-item>
</b-carousel>
`

export const sassInstall = `
npm uninstall node-sass
npm install -D sass@1
`

export const sassBefore = `
@import "~bulma/sass/utilities/_all";

$primary: #8c67ef;
$link: $primary;

@import "~bulma";
@import "~buefy/src/scss/buefy";
`

export const sassAfter = `
@use "bulma/sass" with (
  $primary: #8c67ef,
  $link: #8c67ef
);
@use "buefy/src/scss/buefy";
`

export const oldColors = `
@use "bulma/sass" with (
  $primary: #7957d5,
  $link: #7957d5,
  $info: #167df0
);
@use "buefy/src/scss/buefy";
`

export const lightOnly = `<html data-theme="light">`
