import { useSnackbar } from 'buefy'

import { openInStackBlitz } from './openInStackBlitz'
import type { Project } from './project'

/** Returns `openInStackBlitz()` with a message for the reader when it fails. */
export function useStackBlitz() {
    const snackbar = useSnackbar()
    return async (files: Project, title: string) => {
        if (await openInStackBlitz(files, title)) return
        snackbar.open({
            message: 'StackBlitz could not open. Check your connection. Your code is kept.',
            type: 'is-danger',
        })
    }
}
