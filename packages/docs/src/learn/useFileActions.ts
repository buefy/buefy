import { computed, nextTick } from 'vue'
import type { Ref } from 'vue'
import { useDialog, useSnackbar } from 'buefy'

import { shownPath } from './project'
import type { LiveProject } from './useProject'

/**
 * Creates, renames and deletes files of the Playground. They act on the file that is open.
 * @param codeWork - Shows the files.
 */
export function useFileActions(
    project: LiveProject,
    codeWork: Ref<
        | {
              /** Where the reader goes on after a new name. */
              focusEditor: () => void
              focusFiles: () => void
              offerUndo: (message: string, undo: () => void, focus?: () => void) => void
          }
        | undefined
    >,
) {
    const dialog = useDialog()
    const snackbar = useSnackbar()

    /** Asks until the path is right, or the reader gives up. */
    function askPath(
        texts: { title: string; confirmText: string },
        value: string,
        onPath: (path: string) => void,
        from?: string,
    ) {
        const focused = document.activeElement
        // An entry of the menu is hidden by then
        const opener = focused?.closest('.dropdown')?.querySelector('button') ?? focused
        dialog.prompt({
            ...texts,
            message: 'Name of the file in <code>src</code>, with its ending:',
            inputAttrs: {
                value,
                autocomplete: 'off',
                autocapitalize: 'off',
                spellcheck: 'false',
                'aria-label': 'Name of the file',
            },
            trapFocus: true,
            closeOnConfirm: false,
            onCancel: () => (opener as HTMLElement | null)?.focus(),
            onConfirm(answer, instance) {
                const path = String(answer)
                    .trim()
                    .replace(/^src\//, '')
                const error = project.checkPath(path, from)
                if (error) {
                    instance.validationMessage = error
                    return
                }
                instance.close()
                if (path !== from) onPath(path)
                void nextTick(() => codeWork.value?.focusEditor())
            },
        })
    }

    return computed(() => {
        const path = project.open.value
        const isFixed = project.isFixed(path)
        return [
            {
                id: 'create',
                label: 'New file',
                icon: 'plus',
                isDisabled: false,
                run: () =>
                    askPath(
                        { title: 'New file', confirmText: 'Create' },
                        'components/',
                        project.create,
                    ),
            },
            {
                id: 'rename',
                label: 'Rename this file',
                icon: 'pencil-outline',
                isDisabled: isFixed,
                run: () =>
                    askPath(
                        { title: 'Rename the file', confirmText: 'Rename' },
                        path,
                        (to) => {
                            project.rename(path, to)
                            snackbar.open('Renamed. Imports of this file are not changed for you.')
                        },
                        path,
                    ),
            },
            {
                id: 'delete',
                label: 'Delete this file',
                icon: 'delete-outline',
                isDisabled: isFixed,
                run: () => {
                    const undo = project.remove(path)
                    // Its row is gone, and the button may be disabled for the next file
                    codeWork.value?.offerUndo(`Deleted ${shownPath(path)}.`, undo, () =>
                        codeWork.value?.focusFiles(),
                    )
                },
            },
        ]
    })
}

export type FileAction = ReturnType<typeof useFileActions>['value'][number]
