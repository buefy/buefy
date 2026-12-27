<template>
    <div>
        <Example :component="ExSimple" :code="ExSimpleCode" />

        <Example :component="ExSlot" :code="ExSlotCode" title="Custom pagination buttons">
            <p>
                You can customize the buttons using <b><code>b-pagination-button</code></b> as
                scoped slot.
            </p>
            <p>
                For example, you can customize the inner text or use <code>router-link</code> as
                tag.
            </p>
            <b-message type="is-warning" has-icon>
                You have to switch <code>tag</code> between <code>router-link</code> and
                <code>a</code>, or whichever tag you specify to <code>router-link</code>, according
                to <code>page.disabled</code> flag in the scoped slot props to prevent navigation to
                disabled or non-existing pages.
            </b-message>
        </Example>

        <section class="content">
            <h2 id="accessibility">Accessibility</h2>
            <p>
                The pagination, and the buttons that only show an icon, need a name for screen
                readers. They have an English one. If your app is in another language, set all texts
                of Buefy with the
                <router-link to="/documentation/languages"><code>texts</code> option</router-link>,
                or only these, including the ones of paginated tables:
            </p>
            <CodeView :code="labelsCode" lang="javascript" expanded />
            <p>
                Use <code>aria-label</code>, <code>aria-next-label</code> and
                <code>aria-previous-label</code> to change them for a single pagination.
            </p>
        </section>

        <ApiView :data="api" />
        <VariablesView
            :data="variables"
            link="https://bulma.io/documentation/components/pagination/#sass-and-css-variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage } from 'buefy'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/pagination'
import variables from './variables/pagination'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExSlot from './examples/ExSlot.vue'
import ExSlotCode from './examples/ExSlot.vue?raw'

const labelsCode = `app.use(Buefy, {
    defaultPaginationAriaLabel: 'Pagination',
    defaultPaginationAriaNextLabel: 'Page suivante',
    defaultPaginationAriaPreviousLabel: 'Page précédente',
})`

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
            labelsCode,
            ...shallowFields({
                ExSimple,
                ExSlot,
            }),
            ExSimpleCode,
            ExSlotCode,
        }
    },
})
</script>
