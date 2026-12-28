import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'

import type { Problem } from './problems'
import ProblemsPanel from './ProblemsPanel.vue'

const show = (...problems: Problem[]) =>
    mount(ProblemsPanel, { props: { problems, isStale: false, hasFiles: false } })

it('shows a missing component openly, and folds warnings', async () => {
    const message = 'There is no component “b-buton”. Did you mean “b-button”?'
    const missing: Problem = { kind: 'missing', message, line: 3 }
    const panel = show(missing, { kind: 'warning', message: 'harmless' })
    const errors = panel.get('.problems-panel-errors')
    expect(errors.text()).toContain('The code runs, but a component in it does not exist.')
    expect(errors.text()).toContain(message)
    expect(errors.text()).not.toContain('harmless')
    expect(panel.get('details').text()).toContain('harmless')
    await errors.get('button').trigger('click')
    expect(panel.emitted('select')).toEqual([[missing]])
})

it('says how to go on when there is no suggestion', () => {
    const panel = show({ kind: 'missing', message: 'There is no component “my-row”.' })
    expect(panel.text()).toContain('import your own components')
})
