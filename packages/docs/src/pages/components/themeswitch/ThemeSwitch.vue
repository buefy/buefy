<template>
    <div>
        <div class="content">
            <p>
                <code>b-theme-switch</code> lets users choose one of Bulma's
                <a
                    href="https://bulma.io/documentation/features/themes/"
                    target="_blank"
                    rel="noopener noreferrer"
                    >themes</a
                >. It sets <code>data-theme</code> on <code>&lt;html&gt;</code> to the name of the
                theme. The system option removes the attribute, so that Bulma follows the operating
                system, also when that changes. The choice is remembered in
                <code>localStorage</code>.
            </p>
            <b-message type="is-info">
                The examples control this website: if you choose light, dark or system here, that is
                remembered as its theme.
            </b-message>
        </div>

        <!-- Learns about every choice in the examples, and tells them about the navbar's -->
        <b-theme-switch
            v-show="false"
            :model-value="preference"
            @update:model-value="followExample">
            <template #default />
        </b-theme-switch>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example :component="ExDropdown" :code="ExDropdownCode" title="Dropdown" vertical>
            <p>
                Set <code>variant</code> to change the look. Every variant is made of other Buefy
                components, and all switches on a page stay in sync.
            </p>
        </Example>

        <Example :component="ExButtons" :code="ExButtonsCode" title="Buttons" vertical />

        <Example :component="ExRadio" :code="ExRadioCode" title="Radio" vertical />

        <Example :component="ExToggle" :code="ExToggleCode" title="Toggle" vertical>
            <p>
                Switches between the first two <code>themes</code> other than <code>system</code>.
                The page follows the system until the toggle is used. It has no way back to the
                system theme, so prefer another variant if your users should have one.
            </p>
        </Example>

        <Example :component="ExSwap" :code="ExSwapCode" title="Swap" vertical>
            <p>Like the toggle, as a button that shows the icon of the current theme.</p>
        </Example>

        <Example :component="ExModel" :code="ExModelCode" title="With v-model" vertical>
            <p>
                Use <code>v-model</code> to read or change the choice in your app. When the page
                loads, a stored choice wins over the initial value and updates it. After that, every
                change is stored, whether it comes from the user or from your app.
            </p>
        </Example>

        <Example :component="ExSizes" :code="ExSizesCode" title="Sizes and types" vertical />

        <Example
            :component="ExCustom"
            :code="ExCustomCode"
            title="Custom labels and icons"
            vertical>
            <p>
                Pass objects to <code>themes</code> to set labels and icons. Labels that aren't
                visible are read by screen readers and shown as tooltips. You can also translate the
                labels of the built-in themes once for your whole app with the
                <router-link to="/documentation/constructor-options"
                    >constructor options</router-link
                >. The built-in icons are inline SVGs, so they work with any icon pack, or none.
            </p>
        </Example>

        <Example :component="ExThemes" :code="ExThemesCode" title="Your own themes" vertical>
            <p>
                Add the names of your own Bulma themes to <code>themes</code>. Buefy doesn't include
                any: Ocean and Night are examples, and this website drops them when you leave the
                page. The code that creates them is below.
            </p>
        </Example>

        <div class="content">
            <p>
                With Sass, start from Bulma's <code>light-theme</code> or <code>dark-theme</code>
                and then set the variables that you want to change. Don't leave the first step out:
                on a dark system, the colors that you don't set would come from Bulma's dark theme.
            </p>
        </div>
        <CodeView :code="preformat(themeSass)" lang="scss" expanded />
        <div class="content">
            <p>
                Without Sass, set the same variables yourself, after Buefy's stylesheet. These are
                all the ones that differ between Bulma's light and dark themes:
            </p>
        </div>
        <CodeView :code="preformat(themeCss)" lang="css" />

        <Example :component="ExSlot" :code="ExSlotCode" title="Your own control" vertical>
            <p>
                Use the default slot to build the control from any other component. Restoring,
                storing and syncing still work. Give your control an accessible name.
            </p>
        </Example>

        <Example :component="ExNavbar" :code="ExNavbarCode" title="Navbar" vertical>
            <p>
                Put it in a plain <code>div</code> with the class <code>navbar-item</code>. A
                <code>b-navbar-item</code> closes the mobile menu when a button inside it is
                clicked. At the end of the navbar, set <code>position</code> so that the menu opens
                towards the middle of the page.
            </p>
        </Example>

        <div class="content">
            <h2 class="title is-4">Avoid a flash of the wrong theme</h2>
            <p>
                The component can only restore the choice once Vue has loaded. Add this script to
                the
                <code>&lt;head&gt;</code> of your page, before the stylesheets, to apply it before
                anything is shown. List the names of your themes, and use your own key if you set
                <code>storage-key</code>. With a strict Content Security Policy, inline scripts need
                a nonce or a hash.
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
            <h2 class="title is-4">A default other than the system theme</h2>
            <p>
                A missing key means that nothing was chosen. If your <code>v-model</code> starts
                with the name of a theme, choosing the system option is therefore forgotten after a
                reload. In that case, turn storage off with <code>storage-key=""</code> and save the
                value yourself, or leave <code>system</code> out of <code>themes</code>.
            </p>
        </div>

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage, BThemeSwitch } from 'buefy'

import { preformat, shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'
import { useTheme, type ThemePreference } from '@/composables/useTheme'

import api from './api/themeswitch'
import variables from './variables/themeswitch'
import { headScript, ownCss, themeCss, themeSass } from './usageThemeSwitch'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExDropdown from './examples/ExDropdown.vue'
import ExDropdownCode from './examples/ExDropdown.vue?raw'

import ExButtons from './examples/ExButtons.vue'
import ExButtonsCode from './examples/ExButtons.vue?raw'

import ExRadio from './examples/ExRadio.vue'
import ExRadioCode from './examples/ExRadio.vue?raw'

import ExToggle from './examples/ExToggle.vue'
import ExToggleCode from './examples/ExToggle.vue?raw'

import ExSwap from './examples/ExSwap.vue'
import ExSwapCode from './examples/ExSwap.vue?raw'

import ExModel from './examples/ExModel.vue'
import ExModelCode from './examples/ExModel.vue?raw'

import ExSizes from './examples/ExSizes.vue'
import ExSizesCode from './examples/ExSizes.vue?raw'

import ExCustom from './examples/ExCustom.vue'
import ExCustomCode from './examples/ExCustom.vue?raw'

import ExThemes from './examples/ExThemes.vue'
import ExThemesCode from './examples/ExThemes.vue?raw'

import ExSlot from './examples/ExSlot.vue'
import ExSlotCode from './examples/ExSlot.vue?raw'

import ExNavbar from './examples/ExNavbar.vue'
import ExNavbarCode from './examples/ExNavbar.vue?raw'

export default defineComponent({
    components: { ApiView, BMessage, BThemeSwitch, CodeView, Example, VariablesView },
    data() {
        return {
            api,
            variables,
            headScript,
            ownCss,
            themeCss,
            themeSass,
            preference: useTheme().preference,
            ...shallowFields({
                ExSimple,
                ExDropdown,
                ExButtons,
                ExRadio,
                ExToggle,
                ExSwap,
                ExModel,
                ExSizes,
                ExCustom,
                ExThemes,
                ExSlot,
                ExNavbar,
            }),
            ExSimpleCode,
            ExDropdownCode,
            ExButtonsCode,
            ExRadioCode,
            ExToggleCode,
            ExSwapCode,
            ExModelCode,
            ExSizesCode,
            ExCustomCode,
            ExThemesCode,
            ExSlotCode,
            ExNavbarCode,
        }
    },
    mounted() {
        this.keepSiteTheme()
    },
    beforeUnmount() {
        // Drops the example themes
        this.keepSiteTheme()
    },
    methods: {
        preformat,
        followExample(value: string) {
            if (['light', 'dark', 'system'].includes(value)) {
                useTheme().setPreference(value as ThemePreference)
            } else {
                // An example theme. The navbar needs to know whether it is light.
                useTheme().isLight.value = value !== 'night'
            }
        },
        // This site always sets `data-theme`, and the examples remove it for the system theme
        keepSiteTheme() {
            const { applyTheme, getTheme } = useTheme()
            applyTheme(getTheme())
        },
    },
})
</script>
