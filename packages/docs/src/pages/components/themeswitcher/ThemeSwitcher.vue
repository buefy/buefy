<template>
    <div>
        <div class="content">
            <p>
                <code>b-theme-switcher</code> lets users choose one of Bulma's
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
                The examples control this website: your choice here is remembered as its theme, like
                in the navbar.
            </b-message>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example :component="ExDropdown" :code="ExDropdownCode" title="Dropdown" vertical>
            <p>
                Set <code>variant</code> to change the look. Every variant is made of other Buefy
                components, and all switchers on a page stay in sync.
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

        <Example
            :component="ExIconPack"
            :code="ExIconPackCode"
            title="Icons of another pack"
            vertical>
            <p>
                The icons in <code>themes</code> come from your default icon pack, or from the one
                in <code>icon-pack</code>. This works with Font Awesome, with a
                <router-link to="/documentation/icon">custom icon pack</router-link>, and with a
                default icon component. The example uses Font Awesome.
            </p>
        </Example>

        <div class="content">
            <p>
                To set this up once for your whole app, use the
                <router-link to="/documentation/constructor-options"
                    >constructor options</router-link
                >. <code>defaultThemeSwitcherThemes</code> is the default of <code>themes</code>, so
                it also holds the labels and icons of your own themes. The remaining icons are
                <router-link to="/documentation/icon">icon aliases</router-link>:
                <code>menuDown</code> is the caret of the dropdown, and <code>themeLight</code>,
                <code>themeDark</code>, <code>themeSystem</code> and <code>themeCustom</code> are
                the icons of themes without an <code>icon</code>.
            </p>
        </div>
        <CodeView :code="preformat(appWide)" lang="javascript" expanded />

        <Example :component="ExIconSlot" :code="ExIconSlotCode" title="Icon slot" vertical>
            <p>
                Use the <code>icon</code> slot to show anything else as the icon of a theme, in
                every variant: an icon component, an image, or a color of the theme. The slot is
                hidden from screen readers, because the theme already has a label.
            </p>
        </Example>

        <Example :component="ExThemes" :code="ExThemesCode" title="Your own themes" vertical>
            <p>
                Add the names of your own Bulma themes to <code>themes</code>. Buefy doesn't include
                any: Ocean and Night belong to this website. The
                <router-link to="/documentation/theme-switching#your-own-themes"
                    >Theme Switching</router-link
                >
                guide shows how to create them.
            </p>
        </Example>

        <Example :component="ExSlot" :code="ExSlotCode" title="Your own control" vertical>
            <p>
                Use the default slot to build the control from any other component. Restoring,
                storing and syncing still work. Give your control an accessible name.
            </p>
        </Example>

        <div class="content">
            <h2 id="in-your-app" class="title is-4">In your app</h2>
            <p>
                The
                <router-link to="/documentation/theme-switching">Theme Switching</router-link>
                guide shows how to
                <router-link to="/documentation/theme-switching#in-a-navbar"
                    >put the switcher in a navbar</router-link
                >,
                <router-link to="/documentation/theme-switching#avoid-a-flash-of-the-wrong-theme"
                    >avoid a flash of the wrong theme</router-link
                >
                when the page loads,
                <router-link to="/documentation/theme-switching#your-own-css"
                    >write your own CSS</router-link
                >
                for each theme, and
                <router-link to="/documentation/theme-switching#read-the-theme-in-your-code"
                    >read the theme in your code</router-link
                >.
            </p>
        </div>

        <div class="content">
            <h2 id="server-side-rendering" class="title is-4">Server-side rendering</h2>
            <p>
                The server renders the value of <code>v-model</code>, or the system option without
                one. The stored choice is restored after the component is mounted, so there is no
                hydration mismatch. For Nuxt, see the
                <router-link to="/documentation/theme-switching#server-side-rendering-and-nuxt"
                    >guide</router-link
                >.
            </p>
            <h2 id="a-default-other-than-the-system-theme" class="title is-4">
                A default other than the system theme
            </h2>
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
import { BMessage } from 'buefy'

import { preformat, shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/themeswitcher'
import variables from './variables/themeswitcher'
import { appWide } from './usageThemeSwitcher'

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

import ExIconPack from './examples/ExIconPack.vue'
import ExIconPackCode from './examples/ExIconPack.vue?raw'

import ExIconSlot from './examples/ExIconSlot.vue'
import ExIconSlotCode from './examples/ExIconSlot.vue?raw'

import ExThemes from './examples/ExThemes.vue'
import ExThemesCode from './examples/ExThemes.vue?raw'

import ExSlot from './examples/ExSlot.vue'
import ExSlotCode from './examples/ExSlot.vue?raw'

export default defineComponent({
    components: { ApiView, BMessage, CodeView, Example, VariablesView },
    data() {
        return {
            api,
            variables,
            appWide,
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
                ExIconPack,
                ExIconSlot,
                ExThemes,
                ExSlot,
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
            ExIconPackCode,
            ExIconSlotCode,
            ExThemesCode,
            ExSlotCode,
        }
    },
    methods: { preformat },
})
</script>
