<template>
    <Example title="VNodes">
        <p>
            <code>{{ option }}</code> can also be an array of VNodes. Create them anew for each
            call. If you use the same ones again, components in them can be missing or stop
            reacting.
        </p>
        <CodeView lang="javascript" :code="code" expanded />
    </Example>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'

/**
 * How to pass VNodes to a component that is opened from code. The pages share it, because the
 * same rule applies to all of them (#4705).
 */
export default defineComponent({
    components: {
        CodeView,
        Example,
    },
    props: {
        /** What opens the component, such as `toast.open` */
        call: {
            type: String,
            required: true,
        },
        /** The option that takes the VNodes */
        option: {
            type: String,
            default: 'message',
        },
        /** Whether the VNodes need a background of their own */
        box: Boolean,
    },
    computed: {
        code() {
            const vnodes = "h('p', 'Saved by'), h(UserCard, { id: 1 })"
            const content = this.box ? `h('div', { class: 'box' }, [${vnodes}])` : vnodes
            return `import { h } from 'vue'
import UserCard from './UserCard.vue'

// A function, so that each call gets its own VNodes
const options = () => ({
    ${this.option}: [${content}],
})

this.$buefy.${this.call}(options())`
        },
    },
})
</script>
