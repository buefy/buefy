import { defineComponent } from 'vue'

/**
 * Renders the default slot of a table, which has its columns.
 *
 * @remarks
 * In the table itself, this slot would render each time that a row is selected or checked.
 * Columns made with `v-for` get new functions for their cells then, and nobody can tell whether
 * these show something else. Here, it only renders when something that it uses changes (#4760).
 */
export default defineComponent({
    name: 'BTableColumns',
    // like `BTable`, but vue/compat would treat render() as one of Vue 2
    compatConfig: { INSTANCE_LISTENERS: false, RENDER_FUNCTION: false },
    props: {
        // From `createRowsUpdate()`. The slot renders again together with all rows, also when it
        // uses data that isn't reactive
        update: Object,
    },
    render() {
        const content = this.$slots.default?.()
        // the same nodes as without this component
        return content?.length === 1 ? content[0] : content
    },
})
