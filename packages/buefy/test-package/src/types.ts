import { createApp } from 'vue'
import Buefy, { BButton, useToast } from 'buefy'
import type { BTableProps, BuefyConfigOptions } from 'buefy'

const options: BuefyConfigOptions = { defaultIconPack: 'fa' }
export const app = createApp(BButton).use(Buefy, options)
export const table: BTableProps = { data: [] }
export const open = () => useToast().open('Saved')
export const viaGlobal = () => app.config.globalProperties.$buefy.toast.open('Saved')

// @ts-expect-error - must be a string. Fails if the types resolve to `any`.
export const wrong: BuefyConfigOptions = { defaultIconPack: 1 }

export const configure = () => app.config.globalProperties.$buefy.config.setOptions(options)
// @ts-expect-error - there is no such method. Fails if the config is `any`.
export const wrongConfig = () => app.config.globalProperties.$buefy.config.missing()
