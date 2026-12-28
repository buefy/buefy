<template>
    <div>
        <div class="content">
            <p>
                This is a native <code>&lt;select&gt;</code>. Name it with a
                <router-link to="/documentation/field">Field</router-link> label or with
                <code>aria-label</code>.
            </p>
            <p>
                For a list with a search, several values or levels, see
                <router-link to="#which-one-do-i-use">Which one do I use?</router-link>
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example :component="ExMultiple" :code="ExMultipleCode" title="Multiple" vertical />

        <Example :component="ExIcons" :code="ExIconsCode" title="Icons" vertical />

        <Example :component="ExSizes" :code="ExSizesCode" title="Sizes" vertical />

        <section class="example-section">
            <SectionTitle id="which-one-do-i-use" class="title is-4">
                Which one do I use?
            </SectionTitle>
            <div class="content">
                <p>These components all let people choose from a list:</p>
                <div class="table-container">
                    <table class="table is-fullwidth">
                        <thead>
                            <tr>
                                <th scope="col">Use</th>
                                <th scope="col">For</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <th scope="row">Select</th>
                                <td>
                                    <p class="mb-1">
                                        <strong
                                            >One value from a list that is short enough to
                                            read.</strong
                                        >
                                    </p>
                                    <p>
                                        The browser shows the list, so phones use their own picker.
                                        Options are plain text. With <code>multiple</code>, the list
                                        is always open on computers.
                                    </p>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row">
                                    <router-link
                                        class="is-underlined"
                                        to="/documentation/autocomplete"
                                        >Autocomplete</router-link
                                    >
                                </th>
                                <td>
                                    <p class="mb-1">
                                        <strong
                                            >One value from a long list, or from a server, by
                                            typing.</strong
                                        >
                                    </p>
                                    <p>
                                        You filter <code>data</code> yourself.
                                        <code>v-model</code> is the text in the input, also when it
                                        isn't in the list. The <code>select</code> event has the
                                        chosen item.
                                    </p>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row">
                                    <router-link
                                        class="is-underlined"
                                        to="/documentation/taginput#autocomplete"
                                        >Taginput</router-link
                                    >
                                </th>
                                <td>
                                    <p class="mb-1"><strong>Several values, by typing.</strong></p>
                                    <p>
                                        With <code>autocomplete</code>, people choose from your
                                        list, which you filter yourself. Add
                                        <code>allow-new</code> to accept other values too. A form
                                        that the browser submits doesn't include the tags.
                                    </p>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row">
                                    <router-link
                                        class="is-underlined"
                                        to="/documentation/dropdown#as-a-select-replacement"
                                        >Dropdown with v-model</router-link
                                    >
                                </th>
                                <td>
                                    <p class="mb-1">
                                        <strong
                                            >One or, with <code>multiple</code>, several values from
                                            a short list, with icons or descriptions.</strong
                                        >
                                    </p>
                                    <p>
                                        It isn't a form field: it has no validation, and a form that
                                        the browser submits doesn't include its value. Show the
                                        value in the trigger.
                                    </p>
                                </td>
                            </tr>
                            <tr>
                                <th scope="row">
                                    <router-link
                                        class="is-underlined"
                                        to="/documentation/tree#tree-in-a-dropdown"
                                        >Tree in a dropdown</router-link
                                    >
                                </th>
                                <td>
                                    <p class="mb-1">
                                        <strong
                                            >One or several values from a list with levels.</strong
                                        >
                                    </p>
                                    <p>
                                        You put it together from a dropdown, a tree and a search
                                        input, as the example shows. It isn't a form field either.
                                    </p>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <hr class="is-medium" />
        </section>

        <ApiView :data="api" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import SectionTitle from '@/components/SectionTitle.vue'

import api from './api/select'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExMultiple from './examples/ExMultiple.vue'
import ExMultipleCode from './examples/ExMultiple.vue?raw'

import ExIcons from './examples/ExIcons.vue'
import ExIconsCode from './examples/ExIcons.vue?raw'

import ExSizes from './examples/ExSizes.vue'
import ExSizesCode from './examples/ExSizes.vue?raw'

export default defineComponent({
    components: {
        ApiView,
        Example,
        SectionTitle,
    },
    data() {
        return {
            api,
            ...shallowFields({
                ExSimple,
                ExMultiple,
                ExIcons,
                ExSizes,
            }),
            ExSimpleCode,
            ExMultipleCode,
            ExIconsCode,
            ExSizesCode,
        }
    },
})
</script>
