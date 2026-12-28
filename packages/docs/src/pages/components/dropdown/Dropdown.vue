<template>
    <div>
        <Example :component="ExSimple" :code="ExSimpleCode">
            <p>
                It appears as a modal for tablets and smartphones, more precisely when the screen is
                narrower than <code>$dropdown-mobile-breakpoint</code>. However, dropdowns with
                <code>"hover"</code> trigger won't change its behavior to avoid any malfunction with
                hover. <code>"hover"</code> trigger works like <code>"click"</code> trigger on touch
                devices where hover events do not make sense. <code>"hover"</code> trigger precedes
                <code>"click"</code> trigger.
            </p>
            <p>
                With the keyboard, <kbd>Enter</kbd> or <kbd>Space</kbd> opens a dropdown with the
                <code>"click"</code> trigger and selects an item. When the menu closes after a
                selection, the focus returns to the trigger. <kbd>Escape</kbd> closes the menu.
            </p>
        </Example>

        <Example
            :component="ExContentPosition"
            :code="ExContentPositionCode"
            title="Content and position"
            paddingless>
            <p>
                Add the <code>custom</code> prop to the item to add
                <strong>any type of content</strong>.
            </p>
            <p>
                Add the <code>:focusable="false"</code> prop to the <code>dropdown-item</code> if
                you dont want it to be focusable.
            </p>
        </Example>

        <Example :component="ExAutoPosition" :code="ExAutoPositionCode" title="Automatic position">
            <p>
                With <code>is-auto-right</code> or <code>is-auto-left</code>, the dropdown opens
                upward when it doesn't fit below its trigger and there is more room above. Scroll
                the buttons to the bottom of the window to see it. The date, time and color pickers
                accept the same positions.
            </p>
            <p>
                Inside a modal or another container that scrolls, also add
                <code>append-to-body</code>, so that the container doesn't cut the dropdown off.
            </p>
        </Example>

        <Example
            :component="ExHasLinkDisabled"
            :code="ExHasLinkDisabledCode"
            title="Links within"
            paddingless>
            <p>
                Add the <code>has-link</code> prop to add a anchor tag / router-link, or
                <code>disabled</code> to disable an item.
            </p>
        </Example>

        <Example
            :component="ExCustomize"
            :code="ExCustomizeCode"
            title="Customizing with v-model" />

        <Example :component="ExListbox" :code="ExListboxCode" title="As a select replacement">
            <p>
                Use <code>aria-role="listbox"</code> on the dropdown and
                <code>aria-role="option"</code> on its items to expose the dropdown as a listbox,
                the appropriate semantics when replacing a native <code>select</code>. Selected
                items are exposed via <code>aria-selected</code>.
            </p>
            <p>
                For items with several levels, see the
                <router-link to="/documentation/tree#tree-in-a-dropdown">
                    tree in a dropdown</router-link
                >.
            </p>
        </Example>

        <Example :component="ExCustomizeMultiple" :code="ExCustomizeMultipleCode" title="Multiple">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.6</span>
            </div>
            <p>Add the <code>multiple</code> prop to select one or more item.</p>
        </Example>

        <Example
            :component="ExCustomizeScrollable"
            :code="ExCustomizeScrollableCode"
            title="Scrollable">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.8.18</span>
            </div>
            <p>Add the <code>scrollable</code> prop to make the list scrollable.</p>
            <p>
                When the <code>scrollable</code> prop is set to <code>true</code>, use the
                <code>max-height</code> prop to define the max height of the list.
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

import api from './api/dropdown'
import variables from './variables/dropdown'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExAutoPosition from './examples/ExAutoPosition.vue'
import ExAutoPositionCode from './examples/ExAutoPosition.vue?raw'

import ExContentPosition from './examples/ExContentPosition.vue'
import ExContentPositionCode from './examples/ExContentPosition.vue?raw'

import ExHasLinkDisabled from './examples/ExHasLinkDisabled.vue'
import ExHasLinkDisabledCode from './examples/ExHasLinkDisabled.vue?raw'

import ExCustomize from './examples/ExCustomize.vue'
import ExCustomizeCode from './examples/ExCustomize.vue?raw'

import ExListbox from './examples/ExListbox.vue'
import ExListboxCode from './examples/ExListbox.vue?raw'

import ExCustomizeMultiple from './examples/ExCustomizeMultiple.vue'
import ExCustomizeMultipleCode from './examples/ExCustomizeMultiple.vue?raw'

import ExCustomizeScrollable from './examples/ExCustomizeScrollable.vue'
import ExCustomizeScrollableCode from './examples/ExCustomizeScrollable.vue?raw'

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
                ExContentPosition,
                ExAutoPosition,
                ExHasLinkDisabled,
                ExCustomize,
                ExListbox,
                ExCustomizeMultiple,
                ExCustomizeScrollable,
            }),
            ExSimpleCode,
            ExContentPositionCode,
            ExAutoPositionCode,
            ExHasLinkDisabledCode,
            ExCustomizeCode,
            ExListboxCode,
            ExCustomizeMultipleCode,
            ExCustomizeScrollableCode,
        }
    },
})
</script>
