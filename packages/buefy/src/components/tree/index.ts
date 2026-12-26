import type { App } from 'vue'
import Tree from './Tree.vue'
import { registerComponent } from '../../utils/plugins'

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, Tree)
    },
}

export default Plugin

export { Tree as BTree }

export type {
    SelectionMode as TreeSelectionMode,
    TreeFieldMapping,
    TreeNodeData,
} from '../../utils/TreeHelpers'
