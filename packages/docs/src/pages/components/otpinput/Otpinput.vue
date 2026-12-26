<template>
    <div>
        <Example :component="ExSimple" :code="ExSimpleCode" vertical>
            <p>
                Numeric mode preserves leading zeroes. Set <code>type="text"</code> for codes
                containing letters or other characters. Both modes support browser one-time-code
                autofill.
            </p>
        </Example>

        <Example :component="ExTypes" :code="ExTypesCode" title="Types" vertical />

        <Example :component="ExSizes" :code="ExSizesCode" title="Sizes" vertical />

        <Example :component="ExPositions" :code="ExPositionsCode" title="Positions" vertical>
            <p>Align the OTP input by placing it in a flex container.</p>
        </Example>

        <Example :component="ExRounded" :code="ExRoundedCode" title="Rounded" vertical />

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
            }),
            ExSimpleCode,
            ExTypesCode,
            ExSizesCode,
            ExPositionsCode,
            ExRoundedCode,
        }
    },
})
</script>
