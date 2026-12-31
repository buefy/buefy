<template>
    <div>
        <Example :component="ExSimple" :code="ExSimpleCode" vertical>
            <p>
                Numeric mode preserves leading zeroes. Use
                <code>mode="alphanumeric"</code> to accept letters and digits. Other characters are
                removed as the code is entered. Both modes support browser one-time-code autofill.
            </p>
            <p>
                The boxes show the code as text. If your app uses a tool that records sessions, let
                it hide <code>.b-otpinput</code>, because hiding inputs isn't enough.
            </p>
        </Example>

        <Example :component="ExTypes" :code="ExTypesCode" title="Modes" vertical />

        <Example :component="ExSizes" :code="ExSizesCode" title="Sizes" vertical />

        <Example :component="ExPositions" :code="ExPositionsCode" title="Positions" vertical>
            <p>Align the OTP input by placing it in a flex container.</p>
        </Example>

        <Example :component="ExRounded" :code="ExRoundedCode" title="Rounded" vertical />

        <Example :component="ExStates" :code="ExStatesCode" title="States" vertical>
            <p>
                In a <router-link to="/documentation/field">Field</router-link>, the boxes take its
                <code>type</code>, and screen readers its <code>message</code>.
            </p>
        </Example>

        <ApiView :data="api" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'

import api from './api/otpinput'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExTypes from './examples/ExTypes.vue'
import ExTypesCode from './examples/ExTypes.vue?raw'

import ExSizes from './examples/ExSizes.vue'
import ExSizesCode from './examples/ExSizes.vue?raw'

import ExPositions from './examples/ExPositions.vue'
import ExPositionsCode from './examples/ExPositions.vue?raw'

import ExRounded from './examples/ExRounded.vue'
import ExRoundedCode from './examples/ExRounded.vue?raw'

import ExStates from './examples/ExStates.vue'
import ExStatesCode from './examples/ExStates.vue?raw'

export default defineComponent({
    components: {
        ApiView,
        Example,
    },
    data() {
        return {
            api,
            ...shallowFields({
                ExSimple,
                ExTypes,
                ExSizes,
                ExPositions,
                ExRounded,
                ExStates,
            }),
            ExSimpleCode,
            ExTypesCode,
            ExSizesCode,
            ExPositionsCode,
            ExRoundedCode,
            ExStatesCode,
        }
    },
})
</script>
