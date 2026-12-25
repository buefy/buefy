import { defineComponent } from 'vue'

/*
 * Renders its slot. Vue renders the content of a component after the components before it
 * are created. So the `BTableColumn`s in the default slot of a table have registered
 * themselves by then, also on a server, which renders everything only once.
 */
export default defineComponent({
    name: 'BTableContent',
    render() {
        return this.$slots.default?.()
    },
})
