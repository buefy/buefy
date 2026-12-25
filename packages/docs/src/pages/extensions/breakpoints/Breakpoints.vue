<template>
    <div>
        <div class="buttons">
            <a
                class="button"
                href="https://bulma.io/documentation/start/responsiveness/"
                target="_blank">
                Breakpoints of Bulma
            </a>
            <a
                class="button"
                href="https://developer.mozilla.org/en-US/docs/Web/API/Window/matchMedia"
                target="_blank">
                matchMedia
            </a>
        </div>

        <Example :component="ExBreakpoint" :code="ExBreakpointCode" vertical>
            <p>
                Use the
                <a href="https://bulma.io/documentation/helpers/visibility-helpers/" target="_blank"
                    >visibility helpers</a
                >
                of Bulma if you only want to show or hide something. When your code has to know the
                size of the screen, a small composable is enough, and you don't have to install
                anything. Move <code>useBreakpoint</code> to a file of its own to use it in more
                than one component.
            </p>
        </Example>
    </div>
</template>

<script lang="ts">
import { defineComponent, shallowRef } from 'vue'

import Example from '@/components/Example.vue'
import ExBreakpoint from './examples/ExBreakpoint.vue'
import ExBreakpointCode from './examples/ExBreakpoint.vue?raw'

export default defineComponent({
    components: {
        Example,
    },
    data() {
        return {
            ExBreakpoint: shallowRef(ExBreakpoint),
            ExBreakpointCode,
        }
    },
})
</script>
