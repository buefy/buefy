const { result, dialog } = await this.$buefy.dialog.confirm({
    message: 'Are you sure?',
    ariaRole: 'alertdialog',
    ariaModal: true,
    closeOnConfirm: false,
})
// `result` is `false` after a cancel, and `true` after a confirm
// (the typed text for `prompt()`)
if (result) {
    await save()
    // it stays open because of `closeOnConfirm: false`
    dialog.close()
}
