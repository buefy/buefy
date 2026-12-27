<template>
    <div>
        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example
            :component="ExNonReadonly"
            :code="ExNonReadonlyCode"
            title="Non read-only"
            vertical>
            <p>Use <code>editable</code> to let the user type a time.</p>
        </Example>

        <Example :component="ExRange" :code="ExRangeCode" title="Range" vertical>
            <p>
                You can limit the time range with <code>min-time</code> and
                <code>max-time</code> props.
            </p>
        </Example>

        <Example :component="ExFooter" :code="ExFooterCode" title="Footer" vertical>
            <p>The default slot is added to the footer of the clockpicker.</p>
        </Example>

        <Example :component="ExColors" :code="ExColorsCode" title="Colors" vertical>
            <p>
                Clockpicker supports all <code>is-&lt;color&gt;</code> classes from Bulma, including
                custom colors added at build time. This can be specified in the
                <code>class</code> property or in the <code>type</code> property. Inline display is
                also available by specifying the <code>inline</code> prop.
            </p>
        </Example>

        <div class="content">
            <SectionTitle id="keyboard" class="title is-4">Keyboard</SectionTitle>
            <p>
                <kbd>Enter</kbd> in the input opens the clock and moves the focus into it. The clock
                is a slider for the hour, and then one for the minute. With <code>editable</code>,
                an <kbd>Enter</kbd> that applies a typed time leaves the focus in the input.
            </p>
            <ul>
                <li>
                    The arrow keys choose the next or the previous time that can be selected.
                    <kbd>Page Up</kbd> and <kbd>Page Down</kbd> move by a quarter of the clock,
                    <kbd>Home</kbd> and <kbd>End</kbd> to the first and the last time.
                </li>
                <li>
                    <kbd>Enter</kbd> confirms the hour and continues with the minutes. There, it
                    closes the clock.
                </li>
                <li>
                    <kbd>Tab</kbd> reaches the switches for the hour and the minutes, and AM and PM.
                </li>
                <li><kbd>Escape</kbd> closes the clock and returns the focus to the input.</li>
            </ul>
            <p>
                Screen readers use <code>hours-label</code> and <code>minutes-label</code> as the
                names of the sliders, so set them in the language of your app.
            </p>
            <p>
                If your app renders on a server, see
                <router-link to="/documentation/datepicker#server-side-rendering"
                    >Server-side rendering</router-link
                >
                for what to set.
            </p>
        </div>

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

import api from './api/clockpicker'
import variables from './variables/clockpicker'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExNonReadonly from './examples/ExNonReadonly.vue'
import ExNonReadonlyCode from './examples/ExNonReadonly.vue?raw'

import ExRange from './examples/ExRange.vue'
import ExRangeCode from './examples/ExRange.vue?raw'

import ExFooter from './examples/ExFooter.vue'
import ExFooterCode from './examples/ExFooter.vue?raw'

import ExColors from './examples/ExColors.vue'
import ExColorsCode from './examples/ExColors.vue?raw'
import SectionTitle from '@/components/SectionTitle.vue'

export default defineComponent({
    components: { SectionTitle, ApiView, Example, VariablesView },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExNonReadonly,
                ExRange,
                ExFooter,
                ExColors,
            }),
            ExSimpleCode,
            ExNonReadonlyCode,
            ExRangeCode,
            ExFooterCode,
            ExColorsCode,
        }
    },
})
</script>
