<template>
    <div>
        <div class="content">
            <p>
                Buefy has options that change how an app behaves, so an app has to set them itself.
                Those on this page are off by default, except
                <code>defaultCompatFallthrough</code>, which is on and which you turn off.
                <strong>Nothing changes for an app that sets none of them.</strong> Change one at a
                time, and check what each section says.
            </p>
        </div>
        <CodeView :code="preformat(turnOn)" lang="javascript" expanded />
        <div class="content mt-4">
            <p>
                Without the full bundle, pass them to <code>BuefyOptions</code>. See
                <router-link to="/documentation/constructor-options"
                    >Constructor options</router-link
                >
                for all options.
            </p>
        </div>

        <section>
            <SectionTitle id="id-on-input" class="title is-4">defaultIdOnInput</SectionTitle>
            <div class="content">
                <p>
                    The <code>id</code> of a form component goes to its native element, such as the
                    <code>&lt;input&gt;</code>. So a <code>&lt;label for&gt;</code> anywhere on the
                    page labels the field, and <code>document.getElementById()</code> finds it.
                    <code>class</code> and <code>style</code> stay on the root element.
                </p>
            </div>
            <CodeView :code="preformat(idOnInput)" lang="html" expanded />
            <div class="content mt-4">
                <p>Check before you turn it on:</p>
                <ul>
                    <li>
                        Styles, tests and scripts that use an <code>id</code> to find the root
                        element, such as <code>#email .icon</code>. Use a <code>class</code> for
                        those.
                    </li>
                    <li>
                        Your own components that extend Checkbox, Radio, Switch or one of the
                        buttons, and have their own template. They need a change first, see
                        <router-link to="/documentation/field#id-on-input"
                            >the id of a form component</router-link
                        >. That page also lists where the <code>id</code> stays on the root element.
                    </li>
                </ul>
                <p>To try it on one component first, set its <code>id-on-input</code> prop.</p>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="render-on-open" class="title is-4">defaultRenderOnOpen</SectionTitle>
            <div class="content">
                <p>
                    Dropdown, Autocomplete, Taginput and the date, time and color pickers render
                    what is in a closed menu when it opens for the first time. A page with many of
                    them loads much faster: in one measurement, 200 dropdowns with 30 items each
                    loaded in about 60 ms with the option, and in about 260 ms without it.
                </p>
            </div>
            <CodeView :code="preformat(renderOnOpen)" lang="html" expanded />
            <div class="content mt-4">
                <p>Check before you turn it on:</p>
                <ul>
                    <li>
                        Tests and scripts that look into a closed menu find nothing. Open the menu
                        first.
                    </li>
                    <li>
                        Links in a menu are not in the HTML of a server until the menu opens. Keep
                        links that search engines have to find outside of such a menu, or set
                        <code>:render-on-open="false"</code> on it.
                    </li>
                    <li>
                        Components in a menu are created at the first opening, so their
                        <code>mounted()</code> runs then, and a <code>ref</code> to them is empty
                        before.
                    </li>
                    <li>The first opening of a menu is slower.</li>
                </ul>
                <p>
                    <code>inline</code> pickers and dropdowns don't change. To try it on one
                    component first, set its <code>render-on-open</code> prop.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="programmatic-promise" class="title is-4"
                >defaultProgrammaticPromise</SectionTitle
            >
            <div class="content">
                <p>
                    <code>alert()</code>, <code>confirm()</code> and <code>prompt()</code> of
                    <router-link to="/documentation/dialog">Dialog</router-link> return a Promise,
                    so your code can <code>await</code> the answer. It changes no other component.
                </p>
            </div>
            <CodeView :code="preformat(promise)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>Check before you turn it on:</p>
                <ul>
                    <li>
                        Code that uses the returned dialog, such as
                        <code>dialog.close()</code> or <code>dialog.startLoading()</code>. The
                        return value is now a Promise. The dialog is the second argument of
                        <code>onConfirm</code>, and the <code>dialog</code> of the resolved value.
                    </li>
                    <li>
                        <code>result</code> is <code>false</code> after a cancel. After a confirm it
                        is <code>true</code>, or the text of a prompt. An empty text also gives
                        <code>true</code>.
                    </li>
                    <li>
                        In TypeScript, the return type is the same with and without the option, so
                        you need a type assertion to read <code>result</code>.
                    </li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="buefy-icons" class="title is-4">icons: buefyIcons</SectionTitle>
            <div class="content">
                <p>
                    Buefy draws the icons of its own controls as SVG, such as arrows and the eye of
                    a password field. They don't need an icon font, so they can't be missing while
                    it loads.
                </p>
            </div>
            <CodeView :code="preformat(iconsWithout)" lang="javascript" expanded />
            <CodeView :code="preformat(iconsWith)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>Check before you turn it on:</p>
                <ul>
                    <li>
                        Icons that you name, such as <code>icon-left="home"</code>, still need the
                        font. Remove it only when no icon needs it, see
                        <router-link to="/documentation/icon-sources">Icon Sources</router-link>.
                    </li>
                    <li>
                        Styles, tests and snapshots that use the classes of the icon font, such as
                        <code>.mdi-chevron-left</code>.
                    </li>
                    <li>How the icons look with your own colors and sizes.</li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="compat-fallthrough" class="title is-4"
                >defaultCompatFallthrough: false</SectionTitle
            >
            <div class="content">
                <p>
                    This one is on by default, and most apps should keep it. Turn it off if you want
                    <code>class</code>, <code>style</code> and <code>id</code> on the same element
                    as the other attributes, such as the <code>&lt;input&gt;</code>. If you only
                    need the <code>id</code> there, use <code>defaultIdOnInput</code>.
                </p>
            </div>
            <CodeView :code="preformat(compatFallthrough)" lang="html" expanded />
            <div class="content mt-4">
                <p>
                    Check every <code>class</code> and <code>style</code> on the components that
                    have a <code>compat-fallthrough</code> prop. A margin or a width then applies to
                    the inner element, which can break the layout.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="nuxt" class="title is-4">With Nuxt</SectionTitle>
            <div class="content">
                <p>
                    With the
                    <a href="https://github.com/buefy/nuxt" target="_blank">@buefy/nuxt</a> module,
                    set the options in <code>buefy.options</code>. See the Nuxt tab of
                    <router-link to="/documentation/start">Start</router-link> for how to install
                    it.
                </p>
            </div>
            <CodeView :code="preformat(nuxtOptions)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>
                    <code>nuxt.config.ts</code> can't pass functions to the app, and
                    <code>buefyIcons</code> is one. Set it in <code>app.config.ts</code>:
                </p>
            </div>
            <CodeView :code="preformat(nuxtAppConfig)" lang="javascript" expanded />
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import CodeView from '@/components/CodeView.vue'
import SectionTitle from '@/components/SectionTitle.vue'
import { preformat } from '@/utils'

import {
    compatFallthrough,
    iconsWith,
    iconsWithout,
    idOnInput,
    nuxtAppConfig,
    nuxtOptions,
    promise,
    renderOnOpen,
    turnOn,
} from './usage/betterDefaults'

export default defineComponent({
    components: { CodeView, SectionTitle },
    data() {
        return {
            compatFallthrough,
            iconsWith,
            iconsWithout,
            idOnInput,
            nuxtAppConfig,
            nuxtOptions,
            promise,
            renderOnOpen,
            turnOn,
        }
    },
    methods: { preformat },
})
</script>
