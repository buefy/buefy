import form from '@/pages/learn/lessons/build-a-form/05-success-toast/solution/App.vue?raw'
import { singleFile } from '../project'
import confirm from './Confirm.vue?raw'
import empty from './Empty.vue?raw'
import helloApp from './hello/App.vue?raw'
import helloButton from './hello/components/GreetButton.vue?raw'
import table from './Table.vue?raw'

/** What the Playground can start with. The first one shows when it opens. */
export const examples = [
    { name: 'Hello', files: { 'App.vue': helloApp, 'components/GreetButton.vue': helloButton } },
    { name: 'Sign-up form', files: singleFile(form) },
    { name: 'Table with data from a server', files: singleFile(table) },
    { name: 'Confirm before deleting', files: singleFile(confirm) },
    { name: 'Empty', files: singleFile(empty) },
]
