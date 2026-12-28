<template>
    <div>
        <Example :component="ExSimple" :code="ExSimpleCode" title="Basic usage" vertical>
            <p>With the keyboard, <kbd>Tab</kbd> reaches the tree once. Inside it:</p>
            <ul>
                <li>
                    <kbd>↓</kbd>, <kbd>↑</kbd>, <kbd>Home</kbd> and <kbd>End</kbd> move between the
                    visible nodes.
                </li>
                <li>
                    <kbd>→</kbd> expands a node, or moves into it if it is expanded.
                    <kbd>←</kbd> collapses it, or moves to its parent. On right-to-left pages, the
                    two are swapped.
                </li>
                <li>
                    <kbd>Enter</kbd> does the same as a click: it selects or checks the node, and
                    expands or collapses it unless <code>expand-on-click-node</code> is
                    <code>false</code>.
                </li>
                <li>
                    <kbd>Space</kbd> only checks the node in checkbox mode. Otherwise it does the
                    same as <kbd>Enter</kbd>.
                </li>
            </ul>
        </Example>

        <Example
            :component="ExFieldMapping"
            :code="ExFieldMappingCode"
            title="Custom field mapping"
            vertical />

        <Example
            :component="ExCheckbox"
            :code="ExCheckboxCode"
            title="Checkbox selection with tri-state"
            vertical />

        <Example
            :component="ExLazyLoad"
            :code="ExLazyLoadCode"
            title="Lazy (async) child loading"
            vertical />

        <Example :component="ExFilter" :code="ExFilterCode" title="Filter" vertical>
            <p>
                Only matches and their ancestors are shown. The filter doesn't expand nodes, so
                expand the ones that should show their matches.
            </p>
        </Example>

        <Example :component="ExDropdown" :code="ExDropdownCode" title="Tree in a dropdown" vertical>
            <p>
                Put a tree in a <router-link to="/documentation/dropdown">dropdown</router-link> to
                choose from a hierarchy in a form, such as places, categories or departments. Use it
                when people need to see where an item belongs, or when there are too many items for
                a flat list. For a short list without levels, use a
                <router-link to="/documentation/select">select</router-link>. If people work with
                the tree all the time, show it on the page. For the other ways to choose from a
                list, see
                <router-link to="/documentation/select#which-one-do-i-use"
                    >Which one do I use?</router-link
                >
            </p>
            <p>
                The dropdown opens with the focus in the search and the branch of the chosen city
                open. A search opens all branches. After a choice or <kbd>Escape</kbd>, the focus
                returns to the button. Its <code>aria-label</code> has the label of the field and
                the value, so screen readers say both.
            </p>
        </Example>

        <Example
            :component="ExDropdownMultiple"
            :code="ExDropdownMultipleCode"
            title="Several values in a dropdown"
            :level="3"
            vertical>
            <p>
                With checkboxes, the dropdown stays open until people close it. A checked country
                checks all of its cities, also those that a search hides.
            </p>
        </Example>

        <Example
            :component="ExCustomNode"
            :code="ExCustomNodeCode"
            title="Custom node slot"
            vertical>
            <p>
                A node can also have buttons, links and fields. <kbd>Tab</kbd> reaches them, and
                they get <kbd>Enter</kbd> and <kbd>Space</kbd> themselves. Text fields, selects and
                other controls that use the arrow keys, <kbd>Home</kbd> and <kbd>End</kbd> get those
                too. From a button, a link or a checkbox, they move through the tree.
            </p>
            <p>
                A click on a control is also a click on its node, with the mouse and with a key. Use
                <code>@click.stop</code> on a button that shouldn't select or expand the node.
                Buttons and links in a disabled node do nothing.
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

import api from './api/tree'
import variables from './variables/tree'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'
import ExFieldMapping from './examples/ExFieldMapping.vue'
import ExFieldMappingCode from './examples/ExFieldMapping.vue?raw'
import ExCheckbox from './examples/ExCheckbox.vue'
import ExCheckboxCode from './examples/ExCheckbox.vue?raw'
import ExLazyLoad from './examples/ExLazyLoad.vue'
import ExLazyLoadCode from './examples/ExLazyLoad.vue?raw'
import ExFilter from './examples/ExFilter.vue'
import ExFilterCode from './examples/ExFilter.vue?raw'
import ExDropdown from './examples/ExDropdown.vue'
import ExDropdownCode from './examples/ExDropdown.vue?raw'
import ExDropdownMultiple from './examples/ExDropdownMultiple.vue'
import ExDropdownMultipleCode from './examples/ExDropdownMultiple.vue?raw'
import ExCustomNode from './examples/ExCustomNode.vue'
import ExCustomNodeCode from './examples/ExCustomNode.vue?raw'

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
                ExFieldMapping,
                ExCheckbox,
                ExLazyLoad,
                ExFilter,
                ExDropdown,
                ExDropdownMultiple,
                ExCustomNode,
            }),
            ExSimpleCode,
            ExFieldMappingCode,
            ExCheckboxCode,
            ExLazyLoadCode,
            ExFilterCode,
            ExDropdownCode,
            ExDropdownMultipleCode,
            ExCustomNodeCode,
        }
    },
})
</script>
