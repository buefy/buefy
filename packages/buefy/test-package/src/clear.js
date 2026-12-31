import { createApp, h, ref } from 'vue'
import { BAutocomplete, BTaginput } from 'buefy'

const text = ref('abc')
const tags = ref([])

createApp({
    render: () => [
        h(BAutocomplete, {
            modelValue: text.value,
            'onUpdate:modelValue': (value) => (text.value = value),
            clearable: true,
        }),
        h(BTaginput, {
            modelValue: tags.value,
            'onUpdate:modelValue': (value) => (tags.value = value),
            autocomplete: true,
            allowNew: true,
            keepFirst: true,
            selectOnClickOutside: true,
        }),
    ],
}).mount('#app')
