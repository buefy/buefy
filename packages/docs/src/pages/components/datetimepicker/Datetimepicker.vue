<template>
    <div>
        <div class="content">
            <p>
                The calendar has the same keys as
                <router-link to="/documentation/datepicker">Datepicker</router-link>.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example
            :component="ExEditable"
            :code="ExEditableCode"
            title="Editable (non readonly)"
            vertical>
            <p>Use <code>editable</code> prop to let the user type a date and time.</p>
        </Example>

        <Example :component="ExRange" :code="ExRangeCode" title="Range" vertical>
            <p>
                You can limit the date range with <code>min-datetime</code> and
                <code>max-datetime</code> props.
            </p>
        </Example>

        <Example :component="ExFooter" :code="ExFooterCode" title="Footer" vertical>
            <p>
                You can add a custom footer to the datetimepicker using <code>left</code> and
                <code>right</code> slots.
            </p>
        </Example>

        <Example :component="ExInline" :code="ExInlineCode" title="Inline" vertical>
            <p>
                Datetimepicker can also be shown inline with the <code>inline</code> prop, input is
                removed, set a <code>v-model</code> to get the date.
            </p>
        </Example>

        <Example :component="ExGranularity" :code="ExGranularityCode" title="Granularity" vertical>
            <p>
                Datetimepicker can be set with a minute or hour granularity with
                <code>:timepicker="{ incrementMinutes: 15, incrementHours: 2 }"</code>.
            </p>
        </Example>

        <div class="content">
            <p>
                If your app renders on a server, see
                <router-link to="/documentation/datepicker#server-side-rendering"
                    >Server-side rendering</router-link
                >
                for what to set. The hour format belongs to the timepicker inside:
                <code>:timepicker="{ hourFormat: '24' }"</code>.
            </p>
        </div>

        <div class="content">
            <SectionTitle id="time-zones" class="title is-4">Time zones</SectionTitle>
            <p>
                The picker shows the local time of the browser. <code>tz-offset</code> adds minutes
                to it, and takes them away again from the value you get. To show Tokyo, which is 540
                minutes east of UTC, pass
                <code>540 + (value ?? new Date()).getTimezoneOffset()</code>.
            </p>
            <p>
                This number fits one date only. If the user picks a date on the other side of a
                clock change, there or in the browser, the value you get is an hour off.
            </p>
            <p>
                If that can happen in your app, leave <code>tz-offset</code> out. The value then has
                the day and time that the user picked, but in the time zone of the browser. Keep the
                day and time, and change only the zone. With date-fns-tz, this is
                <code>fromZonedTime(value, 'Asia/Tokyo')</code>, and
                <code>toZonedTime(date, 'Asia/Tokyo')</code> for the date that you pass to the
                picker.
            </p>
        </div>

        <ApiView :data="api" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import SectionTitle from '@/components/SectionTitle.vue'

import api from './api/datetimepicker'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExEditable from './examples/ExEditable.vue'
import ExEditableCode from './examples/ExEditable.vue?raw'

import ExRange from './examples/ExRange.vue'
import ExRangeCode from './examples/ExRange.vue?raw'

import ExFooter from './examples/ExFooter.vue'
import ExFooterCode from './examples/ExFooter.vue?raw'

import ExInline from './examples/ExInline.vue'
import ExInlineCode from './examples/ExInline.vue?raw'

import ExGranularity from './examples/ExGranularity.vue'
import ExGranularityCode from './examples/ExGranularity.vue?raw'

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
                ExEditable,
                ExRange,
                ExFooter,
                ExInline,
                ExGranularity,
            }),
            ExSimpleCode,
            ExEditableCode,
            ExRangeCode,
            ExFooterCode,
            ExInlineCode,
            ExGranularityCode,
        }
    },
})
</script>
