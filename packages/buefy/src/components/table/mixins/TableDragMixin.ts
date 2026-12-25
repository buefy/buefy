import { defineComponent, mergeProps } from 'vue'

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
                onTouchcancelPassive: this.handleColumnTouchCancel,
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
                onTouchcancelPassive: this.handleTouchCancel,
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
            if (!this.canDragRow) return
            if (this.isDraggingColumn) return
            // drag won't start unless the row has been clicked (tapped)
            // I think trapping touch-scrolling is annoying
            if ((this as unknown as TableDragMixinHost)._selectedRow !== row) return
            event.preventDefault()
            this._armTouchDrag(event)
        },
        /*
         * Emits dragover and dragleave events (row on touch-enabled devices)
         *
         * Emits also dragstart if this is the first touchmove after touchstart.
         */
        handleTouchMove(event: TouchEvent) {
            if (!this.canDragRow) return
            if (!this.mayBeTouchDragging) return
            const finger = this._findDraggingTouch(event.changedTouches)
            if (!finger) return
            if (!this.isDraggingRow) {
                const eventTarget = event.target! as HTMLElement
                const tr = eventTarget.closest('tr')
                this.draggedCellContent = tr
                    ? `<table class="table"><tr>${tr.innerHTML}</tr></table>`
                    : eventTarget.innerHTML
                ;(this.$refs.draggedCell as HTMLElement).style.width = tr
                    ? `${tr.offsetWidth}px`
                    : `${eventTarget.offsetWidth}px`
                eventTarget.dispatchEvent(this._createTouchDragEvent(event, finger, 'dragstart'))
            }
            this._updateTouchDragoverTarget(event, finger)
        },
        /*
         * Emits drop and dragend events (row on touch-enabled devices)
         */
        handleTouchEnd(event: TouchEvent) {
            if (!this.canDragRow) return
            const finger = this._findDraggingTouch(event.changedTouches)
            if (!finger) return
            if (this.isDraggingRow) {
                this._dispatchTouchDropAndDragEnd(event)
                ;(this as unknown as TableDragMixinHost)._selectedRow = null
            }
            this._resetTouchDrag()
        },
        /*
         * Emits dragleave and dragend events, but no drop (row on touch-enabled devices)
         */
        handleTouchCancel(event: TouchEvent) {
            if (!this.canDragRow) return
            const finger = this._findDraggingTouch(event.changedTouches)
            if (!finger) return
            if (this.isDraggingRow) {
                this._dispatchTouchDragCancel(event, finger)
                ;(this as unknown as TableDragMixinHost)._selectedRow = null
            }
            this._resetTouchDrag()
        },

        /*
         * Starts monitoring drag-by-touch events (column on touch-enabled devices)
         */
        handleColumnTouchStart(event: TouchEvent) {
            if (!this.canDragColumn) return
            if (this.isDraggingRow) return
            event.preventDefault() // otherwise triggers touch-scrolling
            this._armTouchDrag(event)
        },
        /*
         * Emits dragover and dragleave events (column on touch-enabled devices)
         *
         * Also emits dragstart if this is the first touchmove after touchstart.
         */
        handleColumnTouchMove(event: TouchEvent) {
            if (!this.canDragColumn) return
            if (!this.mayBeTouchDragging) return
            const finger = this._findDraggingTouch(event.changedTouches)
            if (!finger) return
            if (!this.isDraggingColumn) {
                const eventTarget = event.target! as HTMLElement
                this.draggedCellContent = eventTarget.innerHTML
                ;(this.$refs.draggedCell as HTMLElement).style.width =
                    `${eventTarget.offsetWidth}px`
                eventTarget.dispatchEvent(this._createTouchDragEvent(event, finger, 'dragstart'))
            }
            this._updateTouchDragoverTarget(event, finger)
        },
        /*
         * Emits drop and dragend events (column on touch-enabled devices)
         */
        handleColumnTouchEnd(event: TouchEvent) {
            if (!this.canDragColumn) return
            const finger = this._findDraggingTouch(event.changedTouches)
            if (!finger) return
            if (this.isDraggingColumn) {
                this._dispatchTouchDropAndDragEnd(event)
            }
            this._resetTouchDrag()
        },
        /*
         * Emits dragleave and dragend events, but no drop (column on touch-enabled devices)
         */
        handleColumnTouchCancel(event: TouchEvent) {
            if (!this.canDragColumn) return
            const finger = this._findDraggingTouch(event.changedTouches)
            if (!finger) return
            if (this.isDraggingColumn) {
                this._dispatchTouchDragCancel(event, finger)
            }
            this._resetTouchDrag()
        },

        /*
         * A second finger doesn't take over while the first one is still down. If the first one
         * is gone without a `touchend` or `touchcancel`, the new one replaces it.
         */
        _armTouchDrag(event: TouchEvent) {
            if (this.mayBeTouchDragging && this._findDraggingTouch(event.touches)) return
            // a touch event that a test of an app triggers may have no touches
            this.touchDragId = event.changedTouches?.[0]?.identifier
            this.mayBeTouchDragging = true
        },
        _findDraggingTouch(touches: TouchList): Touch | undefined {
            return Array.from(touches ?? []).find((touch) => touch.identifier === this.touchDragId)
        },
        _resetTouchDrag() {
            this.mayBeTouchDragging = false
            this.touchDragId = undefined
            this.touchDragoverTarget = null
        },

        /*
         * `translateTouchAsDragEvent` takes the first finger on the screen, which may be
         * another one than the finger that drags.
         */
        _createTouchDragEvent(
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
                            this._createTouchDragEvent(event, touch, 'dragleave'),
                        )
                    }
                    this.touchDragoverTarget = target
                    target.dispatchEvent(this._createTouchDragEvent(event, touch, 'dragover'))
                }
            } else if (this.touchDragoverTarget != null) {
                this.touchDragoverTarget.dispatchEvent(
                    this._createTouchDragEvent(event, touch, 'dragleave'),
                )
                this.touchDragoverTarget = null
            }
            this.updateDraggedCell(touch)
        },

        /*
         * Shared by `handleTouchEnd`/`handleColumnTouchEnd`: dispatches the
         * final drop (on the element under the touch point) and dragend.
         */
        _dispatchTouchDropAndDragEnd(event: TouchEvent) {
            const finger = this._findDraggingTouch(event.changedTouches)!
            const target = document.elementFromPoint(finger.clientX, finger.clientY)
            if (target != null) {
                target.dispatchEvent(this._createTouchDragEvent(event, finger, 'drop'))
            }
            event.target!.dispatchEvent(this._createTouchDragEvent(event, finger, 'dragend'))
        },

        /*
         * Shared by `handleTouchCancel`/`handleColumnTouchCancel`. The events are those of a
         * canceled drag in the HTML standard: dragleave on the current target, then dragend.
         */
        _dispatchTouchDragCancel(event: TouchEvent, finger: Touch) {
            this.touchDragoverTarget?.dispatchEvent(
                this._createTouchDragEvent(event, finger, 'dragleave'),
            )
            event.target!.dispatchEvent(this._createTouchDragEvent(event, finger, 'dragend'))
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
