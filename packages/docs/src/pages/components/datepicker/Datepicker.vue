<template>
    <div>
        <div class="content">
            <p>
                With the keyboard, <kbd>Enter</kbd> in the input opens the calendar. Press
                <kbd>Tab</kbd> until you reach the days, then the arrow keys move between them,
                <kbd>Enter</kbd> or <kbd>Space</kbd> selects one and <kbd>Escape</kbd> closes it.
            </p>
            <p>
                Give the input a label, for example with the <code>label</code> of a field. Screen
                readers use it as the name of the calendar too.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example
            :component="ExEditable"
            :code="ExEditableCode"
            title="Editable (non readonly)"
            vertical>
            <p>Use <code>editable</code> prop to let the user type a date.</p>
            <p>
                The user can type digits of other scripts, and years as the locale shows them, such
                as <b>2569</b> for 2026 in <code>th-TH</code>. If the typed year is closer to today
                without a conversion, such as <b>2026</b> there, it is used as it is. The Ethiopic
                and Indian calendars always convert it, because their years are too close to the
                usual ones.
            </p>
            <b-message type="is-warning" has-icon>
                Datepicker will try to parse the date using the specified locale format (or the
                browser locale if not defined). Note that it will fallback to
                <a
                    href="https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Date/parse"
                    target="_blank"
                    >Date.parse()</a
                >, which only reads ISO dates such as <b>2026-01-15</b> reliably. Other formats
                depend on the browser. If it does not fit your requirements, you have to pass a
                custom one with <code>date-parser</code> prop, or by setting a
                <router-link to="/documentation/constructor-options">constructor option</router-link
                >.
            </b-message>
        </Example>

        <Example :component="ExRange" :code="ExRangeCode" title="Range" vertical>
            <p>
                You can limit the date range with <code>min-date</code> and
                <code>max-date</code> props.
            </p>
        </Example>

        <Example :component="ExFooter" :code="ExFooterCode" title="Footer" vertical>
            <p>The default slot is added to the footer of the datepicker.</p>
        </Example>

        <Example :component="ExHeader" :code="ExHeaderCode" title="Header" vertical>
            <p>You can add your custom header to the datepicker.</p>
        </Example>

        <Example :component="ExTrigger" :code="ExTriggerCode" title="Trigger" vertical>
            <p>You can add your custom trigger component/s to the datepicker.</p>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.9.0</span>
            </div>
            <b-message type="is-warning">
                You should disable the default <code>mobile-native</code> in order to avoid a
                different UI on mobile
            </b-message>
        </Example>

        <Example :component="ExMonth" :code="ExMonthCode" title="Month picker" vertical>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.7</span>
            </div>
        </Example>

        <Example
            :component="ExProgrammatically"
            :code="ExProgrammaticallyCode"
            title="Programmatically opening"
            vertical>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.7</span>
            </div>
        </Example>

        <Example :component="ExInline" :code="ExInlineCode" title="Inline" vertical>
            <p>
                Datepicker can also be shown inline with the <code>inline</code> prop, input is
                removed, set a <code>v-model</code> to get the date.
            </p>
            <p>
                On screens up to 480px, the calendar gets narrower to fit on the screen. If it is in
                a box that is narrower than that, add
                <code>container-type: inline-size</code> to the styles of the box, and the calendar
                fits into the box.
            </p>
        </Example>

        <Example
            :component="ExUnselectable"
            :code="ExUnselectableCode"
            title="Unselectable"
            vertical>
            <p>
                Datepicker can have certain dates be unselectable with the
                <code>unselectable-dates</code> and <code>unselectable-days-of-week</code> props.
            </p>
        </Example>

        <Example :component="ExEvents" :code="ExEventsCode" title="Events" vertical>
            <p>
                Dates can be passed to the datepicker with the <code>events</code> prop and shown
                with indicators.
            </p>
        </Example>

        <Example
            :component="ExRangeInput"
            :code="ExRangeInputCode"
            title="Select a range of dates"
            vertical>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.8.2</span>
            </div>
            <p>Dates selected can be within a range.</p>
            <p>
                With <code>editable</code>, the user can also type both dates with a dash and spaces
                between them: <b>1/1/2026 - 1/5/2026</b>.
            </p>
        </Example>

        <Example
            :component="ExMultipleInput"
            :code="ExMultipleInputCode"
            title="Select multiple dates"
            vertical>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.8.6</span>
            </div>
            <p>Multiple dates can be selected and don't have to be contiguous.</p>
        </Example>

        <div class="content">
            <SectionTitle id="server-side-rendering" class="title is-4"
                >Server-side rendering</SectionTitle
            >
            <p>
                A server knows neither the language nor the time zone of the visitor, and a page
                that was built in advance has the date of the build. Vue corrects texts when it
                takes over the HTML of the server, but not all colors, positions and disabled
                options. This applies to all date and time pickers. To get the same result in both
                places:
            </p>
            <ul>
                <li>
                    Set <code>locale</code>, or the constructor option <code>defaultLocale</code>.
                    For time pickers and clockpickers, also set <code>hour-format</code>, because
                    browsers don't know every language that a server knows.
                </li>
                <li>
                    Create dates from their parts, such as <code>new Date(2026, 0, 15)</code>. A
                    moment such as <code>new Date('2026-01-15T23:30:00Z')</code> is another day or
                    hour in other time zones. This includes the limits and the events.
                </li>
                <li>
                    Without a value, the browser changes to its current month by itself. Some things
                    can keep the look of the server's month: nearby days that are hidden or can be
                    selected, days with events, and the list of months with <code>min-date</code> or
                    <code>max-date</code>. If you use them, set <code>focused-date</code>. The
                    calendar then always opens in that month.
                </li>
                <li>
                    The mark on today is only added in the browser, so you don't have to do anything
                    for it.
                </li>
            </ul>
            <p>
                If a picker has to depend on the visitor, render it only in the browser, for example
                in <code>&lt;ClientOnly&gt;</code> of Nuxt.
            </p>
        </div>

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage } from 'buefy'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/datepicker'
import variables from './variables/datepicker'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExEditable from './examples/ExEditable.vue'
import ExEditableCode from './examples/ExEditable.vue?raw'

import ExRange from './examples/ExRange.vue'
import ExRangeCode from './examples/ExRange.vue?raw'

import ExFooter from './examples/ExFooter.vue'
import ExFooterCode from './examples/ExFooter.vue?raw'

import ExHeader from './examples/ExHeader.vue'
import ExHeaderCode from './examples/ExHeader.vue?raw'

import ExProgrammatically from './examples/ExProgrammatically.vue'
import ExProgrammaticallyCode from './examples/ExProgrammatically.vue?raw'

import ExTrigger from './examples/ExTrigger.vue'
import ExTriggerCode from './examples/ExTrigger.vue?raw'

import ExMonth from './examples/ExMonth.vue'
import ExMonthCode from './examples/ExMonth.vue?raw'

import ExInline from './examples/ExInline.vue'
import ExInlineCode from './examples/ExInline.vue?raw'

import ExUnselectable from './examples/ExUnselectable.vue'
import ExUnselectableCode from './examples/ExUnselectable.vue?raw'

import ExEvents from './examples/ExEvents.vue'
import ExEventsCode from './examples/ExEvents.vue?raw'

import ExRangeInput from './examples/ExRangeInput.vue'
import ExRangeInputCode from './examples/ExRangeInput.vue?raw'

import ExMultipleInput from './examples/ExMultipleInput.vue'
import ExMultipleInputCode from './examples/ExMultipleInput.vue?raw'
import SectionTitle from '@/components/SectionTitle.vue'

export default defineComponent({
    components: {
        ApiView,
        BMessage,
        Example,
        SectionTitle,
        VariablesView,
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExEditable,
                ExRange,
                ExFooter,
                ExHeader,
                ExProgrammatically,
                ExTrigger,
                ExInline,
                ExUnselectable,
                ExEvents,
                ExMonth,
                ExRangeInput,
                ExMultipleInput,
            }),
            ExSimpleCode,
            ExEditableCode,
            ExRangeCode,
            ExFooterCode,
            ExHeaderCode,
            ExProgrammaticallyCode,
            ExTriggerCode,
            ExInlineCode,
            ExUnselectableCode,
            ExEventsCode,
            ExMonthCode,
            ExRangeInputCode,
            ExMultipleInputCode,
        }
    },
})
</script>
