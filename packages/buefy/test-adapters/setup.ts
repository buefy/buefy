import { beforeAll, beforeEach, expect, inject } from 'vitest'

import './layout.css'
import { overrides } from './overrides'
import { useTestAdapter } from './use-test-adapter'
import { withoutClasses } from './without-classes'

const adapter = inject('cssAdapter')!
useTestAdapter(adapter)

expect.addSnapshotSerializer({
    test: (value) => typeof value === 'string',
    serialize: (value: string) => `"${withoutClasses(value)}"`,
})

const isIn = (test: string, group: string) => test === group || test.startsWith(`${group} > `)

const getOverrides = (test: string) =>
    overrides.filter(
        (item) => item.adapter === adapter && item.tests.some((entry) => isIn(test, entry)),
    )

beforeEach(({ task, skip }) => {
    const [override] = getOverrides(task.fullName)
    if (override?.expect === 'skip') skip(override.reason)
    // the types say that it is read-only, but Vitest looks at it after the test
    if (override) Object.assign(task, { fails: true })
})

type Task = Parameters<Parameters<typeof beforeAll>[0]>[1]['tasks'][number]
const namesOf = (task: Task): string[] => [
    task.fullName,
    ...(task.type === 'suite' ? task.tasks.flatMap(namesOf) : []),
]

// eslint-disable-next-line no-empty-pattern -- Vitest accepts only a pattern here
beforeAll(({}, { file }) => {
    const names = [file.fullName, ...file.tasks.flatMap(namesOf)]
    const unknown = overrides
        .flatMap(({ tests }) => tests)
        .filter((test) => isIn(test, file.fullName) && !names.includes(test))
    expect(unknown, 'overrides of tests that do not exist').toEqual([])
    const doubled = names.filter((name) => getOverrides(name).length > 1)
    expect(doubled, 'tests with two overrides').toEqual([])
})
