export interface HomeQuestion {
    question: string
    /** `{install}` stands for the command of the package manager that the visitor chose. */
    answer: string
    /** What to copy, below the answer. */
    code?: string
    /** Below the answer and the code. */
    note?: string
    /** A page with more, at the end of the answer. */
    page?: { path: string; title: string }
}

export default [
    {
        question: 'Does Buefy support Vue 2?',
        answer: 'No. Buefy 3.x targets Vue 3 exclusively. If you need Vue 2 support, use Buefy 0.9.x (legacy, unmaintained).',
    },
    {
        question: 'How do I install Buefy?',
        answer: 'Run {install}, then register the plugin in your Vue app:',
        code: `import { createApp } from 'vue'
import Buefy from 'buefy'
import 'buefy/dist/css/buefy.css'
import App from './App.vue'

createApp(App).use(Buefy).mount('#app')`,
        note: 'Individual components can also be imported tree-shakably directly from "buefy".',
    },
    {
        question: "How do I customize Buefy's styles?",
        answer: "Buefy is built on Bulma CSS variables. Override variables in your SCSS before importing Buefy's stylesheet, or use CSS custom properties at runtime.",
        page: { path: '/documentation/change-the-look', title: 'Change the Look' },
    },
] as HomeQuestion[]
