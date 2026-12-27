import { defineComponent } from 'vue'

/*
 * Renders its slot. Vue renders the content of a component after the components before it
 * are created. So the `BTableColumn`s in the default slot of a table have registered
 * themselves by then, also on a server, which renders everything only once.
 */
export default defineComponent({
    name: 'BTableContent',
    // vue/compat would treat render() as one of Vue 2
    compatConfig: { MODE: 3 },
    props: {
        // From `createRowsUpdate()`. Vue would skip this component when only a slot of a column
        // has changed
        update: Object,
    },
    emits: ['columnsReady'],
    created() {
        this.$emit('columnsReady')
    },
    render() {
        return this.$slots.default?.({ update: this.update })
    },
})
