import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'

import ExAccordion from './ExAccordion.vue'
import ExCardTemplate from './ExCardTemplate.vue'
import ExPanelTemplate from './ExPanelTemplate.vue'
import ExPosition from './ExPosition.vue'
import ExSimple from './ExSimple.vue'

// Apps copy these examples. The keyboard can't reach a `div` with `role="button"`.
it.each(Object.entries({ ExAccordion, ExCardTemplate, ExPanelTemplate, ExPosition, ExSimple }))(
    '%s opens and closes with real buttons',
    async (_name, example) => {
        for (const collapse of mount(example).findAll('.collapse')) {
            const button = collapse.get('.collapse-trigger > button')
            const content = collapse.get('.collapse-content')
            const wasOpen = button.attributes('aria-expanded') === 'true'

            expect(button.attributes('type')).toBe('button')
            expect(button.attributes('aria-controls')).toBe(content.attributes('id'))
            await button.trigger('click')
            expect(button.attributes('aria-expanded')).toBe(String(!wasOpen))
        }
    },
)
