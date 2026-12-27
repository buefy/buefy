import { createApp } from 'vue'
import Buefy from 'buefy'
import { library } from '@fortawesome/fontawesome-svg-core'
// internal icons
import {
    faCheck,
    faCheckCircle,
    faInfoCircle,
    faExclamationTriangle,
    faExclamationCircle,
    faArrowUp,
    faAngleRight,
    faAngleLeft,
    faAngleDown,
    faEye,
    faEyeSlash,
    faCaretDown,
    faCaretUp,
    faUpload,
    // numberinput buttons and the clear button of autocomplete
    faPlus,
    faMinus,
    faTimesCircle,
    // for the tree
    faCaretRight,
    faFolder,
    faFolderOpen,
    faFile,
    faSpinner,
} from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

import App from './App.vue'

library.add(
    faCheck,
    faCheckCircle,
    faInfoCircle,
    faExclamationTriangle,
    faExclamationCircle,
    faArrowUp,
    faAngleRight,
    faAngleLeft,
    faAngleDown,
    faEye,
    faEyeSlash,
    faCaretDown,
    faCaretUp,
    faUpload,
    faPlus,
    faMinus,
    faTimesCircle,
    // for the tree
    faCaretRight,
    faFolder,
    faFolderOpen,
    faFile,
    faSpinner,
)

const app = createApp(App)
app.component('vue-fontawesome', FontAwesomeIcon)
app.use(Buefy, {
    defaultIconComponent: 'vue-fontawesome',
    defaultIconPack: 'fas',
})
app.mount('#app')
