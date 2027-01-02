import { defineComponent, mergeProps, normalizeClass } from 'vue'

import { buefyClass } from '../../../utils/cssAdapter'
import {
    createAbsoluteElement,
    removeElement,
    translateTouchAsDragEvent,
} from '../../../utils/helpers'
import type { TranslateTouchAsDragEventOptions } from '../../../utils/helpers'
import { isUnmounting, markUnmounting } from '../../../utils/unmountGuard'
import type {
    ITableColumn,
    TableColumnDragEvent,
    TableDragMixinHost,
    TableRow,
    TableRowDragEvent,
} from '../types'

/**
 * The fingers of a touch event that started on what the listener is for. A browser lists only
 * those in `changedTouches`. Events that tests of apps make may lack that list, or name targets
 * outside the listener: then all of them count, so that such a test still gets drag events.
 */
function ownTouches(event: TouchEvent): Touch[] {
    const touches = event.changedTouches?.length ? event.changedTouches : event.touches
    const listener = event.currentTarget as Element | null | undefined
    const all = Array.from(touches ?? [])
    const own = all.filter(
        ({ target }) => !target || target === event.target || !!listener?.contains(target as Node),
    )
    return own.length > 0 ? own : all
}

/**
 * The finger that drags, if the event is about it. Without a known `id`, as after a made
 * `touchstart` with no fingers, it is the first one.
 */
function findDraggingTouch(event: TouchEvent, id: number | undefined) {
    return ownTouches(event).find((touch) => id == null || touch.identifier === id)
}

/**
 * `translateTouchAsDragEvent` takes the first finger on the screen, which may be another one
 * than the finger that drags.
 */
function createTouchDragEvent(
    event: TouchEvent,
    finger: Touch,
    type: TranslateTouchAsDragEventOptions['type'],
) {
    const { view, ctrlKey, shiftKey, altKey, metaKey } = event
    // only what the function reads
    const oneFinger = {
        touches: [finger],
        changedTouches: [finger],
        view,
        ctrlKey,
        shiftKey,
        altKey,
        metaKey,
    } as unknown as TouchEvent
    return translateTouchAsDragEvent(oneFinger, { type })
}

export default defineComponent({
    props: {
        draggable: {
            type: Boolean,
            default: false,
        },
        draggableColumn: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        columndragend: (_event: TableColumnDragEvent) => true,
        columndragleave: (_event: TableColumnDragEvent) => true,
        columndragover: (_event: TableColumnDragEvent) => true,
        columndragstart: (_event: TableColumnDragEvent) => true,
        columndrop: (_event: TableColumnDragEvent) => true,
        dragend: (_event: TableRowDragEvent) => true,
        dragleave: (_event: TableRowDragEvent) => true,
        dragover: (_event: TableRowDragEvent) => true,
        dragstart: (_event: TableRowDragEvent) => true,
        drop: (_event: TableRowDragEvent) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            isDraggingRow: false,
            isDraggingColumn: false,
            // for touch-enabled devices
            mayBeTouchDragging: false,
            // `Touch.identifier` of the finger that drags, which other fingers don't move or end
            touchDragId: undefined as number | undefined,
            touchDragoverTarget: null as Element | null,
            _draggedCellEl: undefined as Element | undefined,
            draggedCellContent: '',
        }
    },
    computed: {
        canDragRow(): boolean {
            return this.draggable && !this.isDraggingColumn
        },
        canDragColumn(): boolean {
            return this.draggableColumn && !this.isDraggingRow
        },
        /*
         * Touch listeners for each header cell, bound only when columns are draggable
         * (#4099). touchstart cancels touch-scrolling so it stays non-passive; the
         * move/end/cancel handlers never call preventDefault, so they are passive.
         * Keyed on the props, not canDragColumn, which flips during a drag.
         */
        columnTouchListeners(): Record<string, (event: TouchEvent) => void> {
            if (!this.draggableColumn) return {}
            return {
                onTouchstart: this.handleColumnTouchStart,
                onTouchmovePassive: this.handleColumnTouchMove,
                onTouchendPassive: this.handleColumnTouchEnd,
                onTouchcancelPassive: this.handleColumnTouchEnd,
            }
        },
    },
    methods: {
        /*
         * Merge a column's `thAttrs` with the header touch listeners. mergeProps
         * concatenates handlers, so a user's own touch handler in `thAttrs` still
         * runs alongside ours instead of being overridden.
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        withColumnTouchListeners(attrs: Record<string, any> | null) {
            return mergeProps(attrs ?? {}, this.columnTouchListeners)
        },
        /*
         * Touch listeners for a row, bound only when rows are draggable (#4099).
         */
        rowTouchListeners(row: TableRow): Record<string, (event: TouchEvent) => void> {
            if (!this.draggable) return {}
            return {
                onTouchstart: (event: TouchEvent) => this.handleTouchStart(event, row),
                onTouchmovePassive: this.handleTouchMove,
                onTouchendPassive: this.handleTouchEnd,
                onTouchcancelPassive: this.handleTouchEnd,
            }
        },
        /*
         * Emits drag start event (row)
         */
        handleDragStart(event: DragEvent, row: TableRow, index: number) {
            if (!this.canDragRow) return
            this.isDraggingRow = true
            this.$emit('dragstart', { event, row, index })
        },
        /*
         * Emits drag leave event (row)
         */
        handleDragEnd(event: DragEvent, row: TableRow, index: number) {
            if (!this.canDragRow) return
            this.isDraggingRow = false
            this.$emit('dragend', { event, row, index })
        },
        /*
         * Emits drop event (row)
         */
        handleDrop(event: DragEvent, row: TableRow, index: number) {
            if (!this.canDragRow) return
            this.$emit('drop', { event, row, index })
        },
        /*
         * Emits drag over event (row)
         */
        handleDragOver(event: DragEvent, row: TableRow, index: number) {
            if (!this.canDragRow) return
            this.$emit('dragover', { event, row, index })
        },
        /*
         * Emits drag leave event (row)
         */
        handleDragLeave(event: DragEvent, row: TableRow, index: number) {
            if (!this.canDragRow) return
            this.$emit('dragleave', { event, row, index })
        },

        /*
         * Emits drag start event (column)
         */
        handleColumnDragStart(event: DragEvent, column: ITableColumn, index: number) {
            if (!this.canDragColumn) return
            this.isDraggingColumn = true
            this.$emit('columndragstart', { event, column, index })
        },

        /*
         * Emits drag leave event (column)
         */
        handleColumnDragEnd(event: DragEvent, column: ITableColumn, index: number) {
            if (!this.canDragColumn) return
            this.isDraggingColumn = false
            this.$emit('columndragend', { event, column, index })
        },

        /*
         * Emits drop event (column)
         */
        handleColumnDrop(event: DragEvent, column: ITableColumn, index: number) {
            if (!this.canDragColumn) return
            this.$emit('columndrop', { event, column, index })
        },

        /*
         * Emits drag over event (column)
         */
        handleColumnDragOver(event: DragEvent, column: ITableColumn, index: number) {
            if (!this.canDragColumn) return
            this.$emit('columndragover', { event, column, index })
        },

        /*
         * Emits drag leave event (column)
         */
        handleColumnDragLeave(event: DragEvent, column: ITableColumn, index: number) {
            if (!this.canDragColumn) return
            this.$emit('columndragleave', { event, column, index })
        },

        /*
         * Starts monitoring drag-by-touch events (row on touch-enabled devices)
         */
        handleTouchStart(event: TouchEvent, row: TableRow) {
            // first, because a lost column drag would fail the next check
            this._releaseLostTouchDrag(event)
            if (!this.canDragRow) return
            if (this.isDraggingColumn) return
            // drag won't start unless the row has been clicked (tapped)
            // I think trapping touch-scrolling is annoying
            if ((this as unknown as TableDragMixinHost)._selectedRow !== row) return
            event.preventDefault()
            // another finger is dragging
            if (this.mayBeTouchDragging) return
            this.touchDragId = ownTouches(event)[0]?.identifier
            this.mayBeTouchDragging = true
        },
        /*
         * Emits dragover and dragleave events (row on touch-enabled devices)
         *
         * Emits also dragstart if this is the first touchmove after touchstart.
         */
        handleTouchMove(event: TouchEvent) {
            if (!this.canDragRow) return
            if (!this.mayBeTouchDragging) return
            const finger = findDraggingTouch(event, this.touchDragId)
            if (!finger) return
            if (!this.isDraggingRow) {
                const eventTarget = event.target! as HTMLElement
                const tr = eventTarget.closest('tr')
                this.draggedCellContent = tr
                    ? `<table class="${this._getDragTableClass()}"><tr>${tr.innerHTML}</tr></table>`
                    : eventTarget.innerHTML
                ;(this.$refs.draggedCell as HTMLElement).style.width = tr
                    ? `${tr.offsetWidth}px`
                    : `${eventTarget.offsetWidth}px`
                eventTarget.dispatchEvent(createTouchDragEvent(event, finger, 'dragstart'))
            }
            this._updateTouchDragoverTarget(event, finger)
        },
        /*
         * Emits drop and dragend events (row on touch-enabled devices). Also takes
         * `touchcancel`, which ends the drag without a drop.
         */
        handleTouchEnd(event: TouchEvent) {
            if (!this.canDragRow) return
            // a long press starts a drag of the browser, which then cancels the touch
            if (!this.mayBeTouchDragging) return
            // another finger. With an unknown one, go on: a made event may have no fingers
            if (this.touchDragId != null && !findDraggingTouch(event, this.touchDragId)) return
            if (this.isDraggingRow) {
                this._dispatchTouchDropAndDragEnd(event)
                ;(this as unknown as TableDragMixinHost)._selectedRow = null
            }
            this._resetTouchDrag()
        },

        /*
         * Starts monitoring drag-by-touch events (column on touch-enabled devices)
         */
        handleColumnTouchStart(event: TouchEvent) {
            // first, because a lost row drag would fail the next check
            this._releaseLostTouchDrag(event)
            if (!this.canDragColumn) return
            if (this.isDraggingRow) return
            event.preventDefault() // otherwise triggers touch-scrolling
            // another finger is dragging
            if (this.mayBeTouchDragging) return
            this.touchDragId = ownTouches(event)[0]?.identifier
            this.mayBeTouchDragging = true
        },
        /*
         * Emits dragover and dragleave events (column on touch-enabled devices)
         *
         * Also emits dragstart if this is the first touchmove after touchstart.
         */
        handleColumnTouchMove(event: TouchEvent) {
            if (!this.canDragColumn) return
            if (!this.mayBeTouchDragging) return
            const finger = findDraggingTouch(event, this.touchDragId)
            if (!finger) return
            if (!this.isDraggingColumn) {
                const eventTarget = event.target! as HTMLElement
                this.draggedCellContent = eventTarget.innerHTML
                ;(this.$refs.draggedCell as HTMLElement).style.width =
                    `${eventTarget.offsetWidth}px`
                eventTarget.dispatchEvent(createTouchDragEvent(event, finger, 'dragstart'))
            }
            this._updateTouchDragoverTarget(event, finger)
        },
        /*
         * Emits drop and dragend events (column on touch-enabled devices). Also takes
         * `touchcancel`, which ends the drag without a drop.
         */
        handleColumnTouchEnd(event: TouchEvent) {
            if (!this.canDragColumn) return
            if (!this.mayBeTouchDragging) return
            if (this.touchDragId != null && !findDraggingTouch(event, this.touchDragId)) return
            if (this.isDraggingColumn) {
                this._dispatchTouchDropAndDragEnd(event)
            }
            this._resetTouchDrag()
        },

        /*
         * The end of a touch drag never reaches the table if the touched element is replaced,
         * the listeners are removed during the drag, or the browser drops the finger without
         * an event. The next touch has to clear what is left.
         */
        _releaseLostTouchDrag(event: TouchEvent) {
            // a new finger can get the id of the lost one
            const isNew = ({ identifier }: Touch) =>
                Array.from(event.changedTouches ?? []).some((it) => it.identifier === identifier)
            // a single finger is the new one, also in made events without `changedTouches`
            const isStillDown =
                event.touches?.length > 1 &&
                Array.from(event.touches).some(
                    (touch) => touch.identifier === this.touchDragId && !isNew(touch),
                )
            // without a touch drag, it is a drag of the browser, by mouse or long press
            if (!this.mayBeTouchDragging || isStillDown) return
            this._resetTouchDrag()
        },
        _resetTouchDrag() {
            this.isDraggingRow = false
            this.isDraggingColumn = false
            this.mayBeTouchDragging = false
            this.touchDragId = undefined
            this.touchDragoverTarget = null
        },

        /*
         * Shared by `handleTouchMove`/`handleColumnTouchMove`: dispatches
         * dragover/dragleave as the touch point crosses between elements.
         */
        _updateTouchDragoverTarget(event: TouchEvent, touch: Touch) {
            const target = document.elementFromPoint(touch.clientX, touch.clientY)
            if (target != null) {
                if (target !== this.touchDragoverTarget) {
                    if (this.touchDragoverTarget != null) {
                        this.touchDragoverTarget.dispatchEvent(
                            createTouchDragEvent(event, touch, 'dragleave'),
                        )
                    }
                    this.touchDragoverTarget = target
                    target.dispatchEvent(createTouchDragEvent(event, touch, 'dragover'))
                }
            } else if (this.touchDragoverTarget != null) {
                this.touchDragoverTarget.dispatchEvent(
                    createTouchDragEvent(event, touch, 'dragleave'),
                )
                this.touchDragoverTarget = null
            }
            this.updateDraggedCell(touch)
        },

        /*
         * Shared by `handleTouchEnd`/`handleColumnTouchEnd`: dispatches the
         * final drop (on the element under the touch point) and dragend.
         *
         * A canceled touch gets the events of a canceled drag in the HTML standard instead:
         * dragleave on the current target, then dragend.
         */
        _dispatchTouchDropAndDragEnd(event: TouchEvent) {
            const finger = findDraggingTouch(event, this.touchDragId)
            if (!finger) return
            if (event.type === 'touchcancel') {
                this.touchDragoverTarget?.dispatchEvent(
                    createTouchDragEvent(event, finger, 'dragleave'),
                )
            } else {
                const target = document.elementFromPoint(finger.clientX, finger.clientY)
                target?.dispatchEvent(createTouchDragEvent(event, finger, 'drop'))
            }
            event.target!.dispatchEvent(createTouchDragEvent(event, finger, 'dragend'))
        },

        /** For an attribute in HTML, where the classes of an adapter could end the text. */
        _getDragTableClass() {
            const classes = normalizeClass(buefyClass.call(this, 'table.drag-table', 'table'))
            return classes.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
        },

        updateDraggedCell({ clientX, clientY }: { clientX: number; clientY: number }) {
            const cellRect = (this.$refs.draggedCell as HTMLElement).getBoundingClientRect()
            const top = clientY + window.scrollY - cellRect.height / 2
            const left = clientX + window.scrollX - cellRect.width / 2
            ;(this.$refs.draggedCell as HTMLElement).style.top = `calc(${top}px)`
            ;(this.$refs.draggedCell as HTMLElement).style.left = `calc(${left}px)`
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        // appends `draggedCell` to the body whenever `draggable` or
        // `draggableColumn` becomes true
        // starts watching here to make sure the DOM is ready
        const prepareDraggedCell = (isDraggable: boolean) => {
            if (isDraggable && this.$data._draggedCellEl == null) {
                this.$data._draggedCellEl = createAbsoluteElement(
                    this.$refs.draggedCell as HTMLElement,
                )
            }
        }
        this.$watch('draggable', prepareDraggedCell, { immediate: true })
        this.$watch('draggableColumn', prepareDraggedCell, { immediate: true })
    },
    beforeUnmount() {
        markUnmounting(this)
        // the table may go away in the middle of a touch drag
        this.touchDragoverTarget = null
        if (this.$data._draggedCellEl) {
            removeElement(this.$data._draggedCellEl)
        }
    },
})
