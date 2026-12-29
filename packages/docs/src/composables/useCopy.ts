import { ref } from 'vue'

/** Copies a text, and tells for two seconds how it went. */
export function useCopy() {
    const result = ref<'copied' | 'failed'>()
    let timer: ReturnType<typeof setTimeout> | undefined

    async function copy(text: string) {
        try {
            // Missing without HTTPS, and it can be forbidden
            await navigator.clipboard.writeText(text)
            result.value = 'copied'
        } catch {
            result.value = 'failed'
        }
        clearTimeout(timer)
        timer = setTimeout(() => (result.value = undefined), 2000)
    }

    return { result, copy }
}

/** What a screen reader says about it. */
export const COPY_STATUS = {
    copied: 'Copied to clipboard',
    failed: 'Could not copy: the browser does not allow it',
}
