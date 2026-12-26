// Override specific icon aliases to use @fortawesome/vue-fontawesome
import { createApp } from 'vue'
import Buefy from 'buefy'
import { library } from '@fortawesome/fontawesome-svg-core'
import { faCheck, faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

import App from './App.vue'

library.add(faCheck, faChevronLeft, faChevronRight)

const app = createApp(App)
app.use(Buefy, {
    iconAliases: {
        check: {
            type: 'component',
            component: FontAwesomeIcon,
            icon: ['fas', 'check'],
        },
        chevronLeft: {
            type: 'component',
            component: FontAwesomeIcon,
            icon: ['fas', 'chevron-left'],
        },
        chevronRight: {
            type: 'component',
            component: FontAwesomeIcon,
            icon: ['fas', 'chevron-right'],
        },
    },
})
app.mount('#app')
