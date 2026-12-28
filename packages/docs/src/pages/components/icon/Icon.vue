<template>
    <div>
        <p class="content">
            Buefy is compatible with both
            <a href="https://materialdesignicons.com/" target="_blank">Material Design Icons</a> ,
            <a href="http://fontawesome.io/" target="_blank">FontAwesome 4</a> and
            <a href="https://fontawesome.com/" target="_blank">FontAwesome 5</a> but you can also
            add your custom icon pack.<br />
            They adapt to most elements background automatically — but you can also override their
            colors.
        </p>

        <b-message type="is-info">
            To show icons without an icon font, or to take them from another icon library, see
            <router-link to="/documentation/icon-sources">Icon Sources</router-link>.
        </b-message>

        <Example :component="ExMdi" :code="ExMdiCode" title="Material Design Icons" vertical />

        <b-message type="is-info">
            Using <code>far</code> or <code>fad</code> while having FontAwesome free tier might have
            missing icons.
        </b-message>

        <Example :component="ExFa" :code="ExFaCode" title="FontAwesome" vertical />

        <b-message type="is-info">
            You can set the <code>defaultIconComponent</code> constructor option to render icons
            with the
            <a href="https://www.npmjs.com/package/@fortawesome/vue-fontawesome" target="_blank"
                >vue-fontawesome</a
            >
            component.
        </b-message>

        <div class="example is-paddingless">
            <CodeView :code="preformat(usage)" lang="javascript" expanded />
        </div>

        <Example
            :component="ExObjectSyntax"
            :code="ExObjectSyntaxCode"
            title="Object syntax"
            vertical>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.0</span>
            </div>
            <p>
                You can also use object syntax for <code>type</code> props just like Vuejs
                <code>class</code>.
            </p>
        </Example>

        <Example :component="ExCustom" :code="ExCustomCode" title="Custom Icon Pack" vertical>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.8.3</span>
            </div>
            <p>You can also add your own custom font.</p>
        </Example>

        <Example :component="ExAliases" :code="ExAliasesCode" title="Icon Aliases" vertical>
            <div class="tags has-addons">
                <span class="tag is-success">New</span>
            </div>
            <p>
                Use the <code>alias</code> prop to render icons by name from the global
                <code>iconAliases</code> config. Built-in aliases use inline SVG with
                <code>fill="currentColor"</code>, so the <code>type</code> prop controls the color
                at runtime — no CSS rebuild needed.
            </p>
        </Example>

        <b-message type="is-info">
            Override any alias at install time to use
            <a href="https://www.npmjs.com/package/@fortawesome/vue-fontawesome" target="_blank"
                >vue-fontawesome</a
            >
            or any other icon component via <code>ComponentIconAlias</code>. To use an icon of a
            pack, such as Font Awesome's CSS classes or your custom icon pack, give the alias as
            <code>{ type: 'css', pack: 'fas', icon: 'check' }</code>.
        </b-message>

        <div class="example is-paddingless">
            <CodeView :code="preformat(usageAliases)" lang="javascript" expanded />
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

import api from './api/icon'
import variables from './variables/icon'
import usage from './usage.js?raw'

import ExMdi from './examples/ExMdi.vue'
import ExMdiCode from './examples/ExMdi.vue?raw'

import ExFa from './examples/ExFa.vue'
import ExFaCode from './examples/ExFa.vue?raw'

import ExObjectSyntax from './examples/ExObjectSyntax.vue'
import ExObjectSyntaxCode from './examples/ExObjectSyntax.vue?raw'

import ExCustom from './examples/ExCustom.vue'
import ExCustomCode from './examples/ExCustom.vue?raw'

import ExAliases from './examples/ExAliases.vue'
import ExAliasesCode from './examples/ExAliases.vue?raw'

import usageAliases from './usageAliases.js?raw'

export default defineComponent({
    components: {
        ApiView,
        BMessage,
        CodeView,
        Example,
        VariablesView,
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExMdi,
                ExFa,
                ExObjectSyntax,
                ExCustom,
                ExAliases,
            }),
            ExMdiCode,
            ExFaCode,
            ExObjectSyntaxCode,
            ExCustomCode,
            ExAliasesCode,
            usage,
            usageAliases,
        }
    },
    methods: {
        preformat,
    },
})
</script>
