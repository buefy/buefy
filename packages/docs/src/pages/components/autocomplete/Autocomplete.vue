<template>
    <div>
        <div class="content">
            <p>
                Not sure if you need an autocomplete, a select or a taginput? See
                <router-link to="/documentation/select#which-one-do-i-use"
                    >Which one do I use?</router-link
                >
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode">
            <p>
                With the keyboard, the arrow keys open the list and move through it,
                <kbd>Enter</kbd> selects the highlighted item, and <kbd>Escape</kbd> closes the
                list. Screen readers announce the input as a combobox with a list of suggestions, so
                name it with <code>aria-label</code> or put it in a field with a <code>label</code>.
                The field links its label to the input by itself. If you set
                <code>label-for</code> yourself, give the autocomplete the same <code>id</code>. If
                you set another <code>role</code>, the input isn't announced as a combobox.
            </p>
        </Example>

        <Example :component="ExObjArray" :code="ExObjArrayCode" title="Object array" />

        <Example :component="ExHeader" :code="ExHeaderCode" title="Header">
            <p>You can add your custom header to the autocomplete.</p>
        </Example>

        <Example :component="ExFooter" :code="ExFooterCode" title="Footer">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.6</span>
            </div>
            <p>You can add your custom footer to the autocomplete.</p>
        </Example>

        <Example :component="ExGroups" :code="ExGroupsCode" title="Groups">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.9.2</span>
            </div>
            <p>You can show options by groups</p>
        </Example>

        <Example :component="ExKeepFirst" :code="ExKeepFirstCode" title="Keep First">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.9.9</span>
            </div>
            <p>
                You can select the first option when pressing enter or tab with
                <code>keep-first</code>. After <kbd>Escape</kbd> has closed the list, nothing is
                selected.
            </p>
            <p>
                Additionally, use <code>select-on-click-outside</code> to automatically select the
                first element when clicking outside of the <code>input</code> element.
            </p>
        </Example>

        <Example
            :component="ExCustomAsync"
            :code="ExCustomAsyncCode"
            title="Async with custom template">
            <p>You can have a custom template by adding a scoped slot to it.</p>
            <p>
                <small
                    >Data from Buefy's public mock API (<a
                        href="https://buefy.org/api/v1/throwbacks.json"
                        target="_blank"
                        >buefy.org/api/v1/throwbacks.json</a
                    >, fictional sample data).</small
                >
            </p>
        </Example>

        <Example
            :component="ExInfiniteScroll"
            :code="ExInfiniteScrollCode"
            title="Async with infinite scroll">
            <p>
                With <code>check-infinite-scroll</code> and <code>infinite-scroll</code> event you
                can listen to the end of the scroll list to implement an infinite scroll strategy.
            </p>
            <p>
                <small
                    >Data from Buefy's public mock API (<a
                        href="https://buefy.org/api/v1/throwbacks.json"
                        target="_blank"
                        >buefy.org/api/v1/throwbacks.json</a
                    >, fictional sample data).</small
                >
            </p>
        </Example>

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/autocomplete'
import variables from './variables/autocomplete'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExObjArray from './examples/ExObjArray.vue'
import ExObjArrayCode from './examples/ExObjArray.vue?raw'

import ExHeader from './examples/ExHeader.vue'
import ExHeaderCode from './examples/ExHeader.vue?raw'

import ExFooter from './examples/ExFooter.vue'
import ExFooterCode from './examples/ExFooter.vue?raw'

import ExGroups from './examples/ExGroups.vue'
import ExGroupsCode from './examples/ExGroups.vue?raw'

import ExCustomAsync from './examples/ExCustomAsync.vue'
import ExCustomAsyncCode from './examples/ExCustomAsync.vue?raw'

import ExInfiniteScroll from './examples/ExInfiniteScroll.vue'
import ExInfiniteScrollCode from './examples/ExInfiniteScroll.vue?raw'

import ExKeepFirst from './examples/ExKeepFirst.vue'
import ExKeepFirstCode from './examples/ExKeepFirst.vue?raw'

export default defineComponent({
    components: {
        ApiView,
        Example,
        VariablesView,
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExObjArray,
                ExHeader,
                ExFooter,
                ExCustomAsync,
                ExInfiniteScroll,
                ExGroups,
                ExKeepFirst,
            }),
            ExSimpleCode,
            ExObjArrayCode,
            ExHeaderCode,
            ExFooterCode,
            ExCustomAsyncCode,
            ExInfiniteScrollCode,
            ExGroupsCode,
            ExKeepFirstCode,
        }
    },
})
</script>
