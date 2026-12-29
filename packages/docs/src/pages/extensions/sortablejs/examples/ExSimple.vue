<template>
    <section>
        <b-field label="What's your favourite food?">
            <b-taginput
                ref="taginput"
                class="taginput-sortable"
                v-sortable="sortableOptions"
                v-model="tags"
                ellipsis
                icon="label"
                placeholder="Add a food">
            </b-taginput>
        </b-field>
        <p class="content"><b>Tags:</b> {{ tags }}</p>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { Directive, DirectiveBinding } from 'vue'
// You have to install sortable.js to use it:
// 'npm install sortablejs'
// 'npm install --save-dev @types/sortablejs'
import Sortable from 'sortablejs'

import { BField, BTaginput } from 'buefy'

type BTaginputInstance = InstanceType<typeof BTaginput>

interface SortableContainer extends HTMLElement {
    _sortable: Sortable
}

const createSortable = (
    el: HTMLElement,
    options: Sortable.Options,
    getTaginput: () => BTaginputInstance,
) => {
    return Sortable.create(el, {
        ...options,
        onEnd: function (evt) {
            const taginput = getTaginput()
            const data = taginput.$data.tags
            const item = data[evt.oldIndex!]
            if (evt.newIndex! > evt.oldIndex!) {
                for (let i = evt.oldIndex!; i < evt.newIndex!; i++) {
                    data[i] = data[i + 1]
                }
            } else {
                for (let i = evt.oldIndex!; i > evt.newIndex!; i--) {
                    data[i] = data[i - 1]
                }
            }
            data[evt.newIndex!] = item
            taginput.$emit('update:modelValue', [...data])
            taginput.$buefy.toast.open({
                message: [`Moved ${item} from row ${evt.oldIndex! + 1} to ${evt.newIndex! + 1}`],
            })
        },
    })
}

/*
 * `binding.instance` is the component whose template has the directive, not the
 * taginput, so the taginput is found by its `ref`. Read it when it's needed, as
 * it isn't set yet when the directive mounts.
 */
const taginputOf = (binding: DirectiveBinding) =>
    binding.instance!.$refs.taginput as BTaginputInstance

/*
 * We add a new instance of Sortable when the element
 * is bound, and destroy it when it's unbound. Don't recreate it on updates: the
 * taginput updates when a drag starts and its input loses focus, and a new
 * instance would drop that drag.
 */
const sortable: Directive<HTMLElement, Sortable.Options> = {
    beforeMount(el, binding) {
        const container = el.querySelector('.taginput-container') as SortableContainer
        container._sortable = createSortable(container, binding.value, () => taginputOf(binding))
    },
    unmounted(el) {
        const container = el.querySelector('.taginput-container') as SortableContainer
        container._sortable.destroy()
    },
}

export default defineComponent({
    components: {
        BField,
        BTaginput,
    },
    directives: { sortable },
    data() {
        return {
            sortableOptions: {
                chosenClass: 'is-primary',
                draggable: '.tag',
            },
            tags: ['Pizza', 'Ice cream', 'Cake'],
        }
    },
})
</script>

<style>
.taginput-sortable .tag {
    cursor: grab !important;
}
</style>
