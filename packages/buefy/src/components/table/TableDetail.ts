import { defineComponent, renderSlot } from 'vue'
import type { PropType, Slots } from 'vue'

/** Renders the `detail` slot of a table for one of its rows. */
export default defineComponent({
    name: 'BTableDetail',
    compatConfig: { MODE: 3 },
    props: {
        slots: {
            type: Object as PropType<Slots>,
            required: true,
        },
        row: null,
        index: Number,
        // a new array each time the row renders, because `slots` stays the same object
        update: Array,
    },
    render() {
        return renderSlot(this.slots, 'detail', { row: this.row, index: this.index })
    },
})
