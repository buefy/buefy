import { h, onBeforeUnmount } from 'vue'
import { useDialog } from 'buefy'

export function useConfirm() {
    const dialog = useDialog()

    let leave = () => {}
    onBeforeUnmount(() => leave())

    return (question: string) =>
        new Promise<boolean>((resolve) => {
            const opener = document.activeElement as HTMLElement | null
            const answer = (isYes: boolean) => {
                opener?.focus()
                resolve(isYes)
            }
            const box = dialog.confirm({
                message: [h('span', { role: 'alert' }, question)],
                type: 'is-danger',
                confirmText: 'Delete',
                cancelText: 'Keep',
                focusOn: 'cancel',
                ariaRole: 'alertdialog',
                ariaModal: true,
                onConfirm: () => answer(true),
                onCancel: () => answer(false),
            })
            leave = () => {
                if ('close' in box) box.close()
                resolve(false)
            }
        })
}
