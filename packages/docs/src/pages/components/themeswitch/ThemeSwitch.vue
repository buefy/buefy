<template>
    <!-- A native `change` event of the inputs in the examples -->
    <div @change="followExample">
        <div class="content">
            <p>
                <code>b-theme-switch</code> controls Bulma's own
                <a
                    href="https://bulma.io/documentation/features/dark-mode/"
                    target="_blank"
                    rel="noopener noreferrer"
                    >light and dark themes</a
                >. Light and dark set <code>data-theme</code> on <code>&lt;html&gt;</code>. The
                system option removes it, so that Bulma follows the operating system, also when that
                changes. The choice is remembered in <code>localStorage</code>.
            </p>
            <b-message type="is-info">
                The examples control this website: your choice here is remembered as its theme.
            </b-message>
        </div>

        <div :key="examplesKey">
            <Example :component="ExSimple" :code="ExSimpleCode" vertical />

            <Example :component="ExModel" :code="ExModelCode" title="With v-model" vertical>
                <p>
                    Use <code>v-model</code> to read or change the choice in your app. When the page
                    loads, a stored choice wins over the initial value and updates it. After that,
                    every change is stored, whether it comes from the user or from your app.
                </p>
            </Example>

            <Example :component="ExSizes" :code="ExSizesCode" title="Sizes" vertical>
                <p>Switches on the same page stay in sync.</p>
            </Example>

            <Example
                :component="ExCustom"
                :code="ExCustomCode"
                title="Custom labels and icons"
                vertical>
                <p>
                    The labels are read by screen readers and shown as tooltips. Translate them with
                    props, or once for your whole app with the
                    <router-link to="/documentation/constructor-options"
                        >constructor options</router-link
                    >. The built-in icons are inline SVGs, so they work with any icon pack, or none.
                </p>
            </Example>

            <Example :component="ExNavbar" :code="ExNavbarCode" title="Navbar" vertical>
                <p>
                    Put it in a <code>b-navbar-item</code> with <code>tag="div"</code>. The mobile
                    menu stays open when an option is picked.
                </p>
            </Example>
        </div>

        <div class="content">
            <h2 class="title is-4">Avoid a flash of the wrong theme</h2>
            <p>
                The component can only restore the choice once Vue has loaded. Add this script to
                the
                <code>&lt;head&gt;</code> of your page, before the stylesheets, to apply it before
                anything is shown. Use your own key if you set <code>storage-key</code>. With a
                strict Content Security Policy, inline scripts need a nonce or a hash.
            </p>
        </div>
        <CodeView :code="preformat(headScript)" lang="html" expanded />

        <div class="content">
            <h2 class="title is-4">Your own CSS</h2>
            <p>
                Rules for <code>[data-theme="dark"]</code> alone don't apply while the system option
                is selected. Use Bulma's variables, or add a rule for the system theme too.
            </p>
        </div>
        <CodeView :code="preformat(ownCss)" lang="css" expanded />

        <div class="content">
            <h2 class="title is-4">Server-side rendering</h2>
            <p>
                The server renders the value of <code>v-model</code>, or the system option without
                one. The stored choice is restored after the component is mounted, so there is no
                hydration mismatch.
            </p>
            <h2 class="title is-4">Dark by default</h2>
            <p>
                A missing key means that nothing was chosen. If your <code>v-model</code> starts
                with <code>light</code> or <code>dark</code>, choosing the system option is
                therefore forgotten after a reload. In that case, turn storage off with
                <code>storage-key=""</code> and save the value yourself.
            </p>
        </div>

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage } from 'buefy'

import { preformat, shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'
import { useTheme, type ThemePreference } from '@/composables/useTheme'

import api from './api/themeswitch'
import variables from './variables/themeswitch'
import { headScript, ownCss } from './usageThemeSwitch'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExModel from './examples/ExModel.vue'
import ExModelCode from './examples/ExModel.vue?raw'

import ExSizes from './examples/ExSizes.vue'
import ExSizesCode from './examples/ExSizes.vue?raw'

import ExCustom from './examples/ExCustom.vue'
import ExCustomCode from './examples/ExCustom.vue?raw'

import ExNavbar from './examples/ExNavbar.vue'
import ExNavbarCode from './examples/ExNavbar.vue?raw'

export default defineComponent({
    components: { ApiView, BMessage, CodeView, Example, VariablesView },
    data() {
        return {
            api,
            variables,
            headScript,
            ownCss,
            examplesKey: 0,
            preference: useTheme().preference,
            ...shallowFields({ ExSimple, ExModel, ExSizes, ExCustom, ExNavbar }),
            ExSimpleCode,
            ExModelCode,
            ExSizesCode,
            ExCustomCode,
            ExNavbarCode,
        }
    },
    watch: {
        // The examples don't notice the switcher in the navbar, so render them again
        async preference(value: ThemePreference) {
            const shown = (this.$el as HTMLElement).querySelector<HTMLInputElement>(
                '.b-theme-switch-input:checked',
            )
            if (shown?.value === value) return
            this.examplesKey++
            await this.$nextTick()
            this.keepSiteTheme()
        },
    },
    mounted() {
        this.keepSiteTheme()
    },
    methods: {
        preformat,
        followExample({ target }: Event) {
            const input = target as HTMLInputElement
            if (!input.classList.contains('b-theme-switch-input')) return
            useTheme().setPreference(input.value as ThemePreference)
        },
        // This site always sets `data-theme`, and the examples remove it for the system theme
        keepSiteTheme() {
            const { applyTheme, getTheme } = useTheme()
            applyTheme(getTheme())
        },
    },
})
</script>
