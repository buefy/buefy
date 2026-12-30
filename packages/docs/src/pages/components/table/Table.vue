<template>
    <div>
        <b-message type="is-warning" title="Recently refactored">
            This component recently went through a major refactor to remove a "god component"
            pattern. Please be on the lookout for bugs and
            <a href="https://github.com/buefy/buefy/issues" target="_blank" rel="noopener"
                >report any regressions you find</a
            >.
        </b-message>

        <Example :component="ExSimple" :code="ExSimpleCode">
            <p>
                To show a data table is very simple, you just need a
                <code>data</code> and a <code>columns</code> prop.
            </p>
            <p>
                The values are shown as text. For HTML that your app trusts, add
                <code>renderHtml: true</code> to the column. Never do that with text from your
                users. For other content, such as links, use a
                <code>&lt;b-table-column&gt;</code> with a slot, where
                <code v-pre>{{ row.name }}</code> always shows text.
            </p>
        </Example>

        <Example :component="ExSandbox" :code="ExSandboxCode" title="Sandbox with custom template">
            <p>
                To show a custom row template, you
                <b>should not use the <code>columns</code> prop</b>, but add it within the scoped
                slot as a component.
            </p>
            <p>Also you can add an <code>empty</code> named slot to show when there's no data.</p>
        </Example>

        <Example :component="ExSelection" :code="ExSelectionCode" title="Selection">
            <p>
                You can show a <strong>single selected</strong> row by passing the corresponding
                object to the <code>selected</code> prop. Use <code>v-model:selected</code> to make
                it two-way binding — selected object will mutate if user clicks on row.
            </p>
            <p>
                Use <code>focusable</code> prop make table to be focused and navigable with a
                keyboard using the <kbd>Up</kbd> and <kbd>Down</kbd> arrow keys.
            </p>
        </Example>

        <Example :component="ExCheckable" :code="ExCheckableCode" title="Checkable">
            <p>
                You can add checkboxes to rows by using the
                <code>checkable</code> prop.
            </p>
            <p>
                To show which rows are <strong>checked</strong>, you have to pass the corresponding
                object array to the <code>checked-rows</code> prop. Use
                <code>v-model:checked-rows</code> to make it two-way binding — checked object array
                will mutate if user clicks on checkboxes.
            </p>
            <p>
                Screen readers need a name for each checkbox. Buefy puts its own text before what
                the first column shows in that row, such as <em>Select row Jesse</em>. The browser
                reads the cell for it, so the name always tells what the cell shows at that moment,
                and leaves out what is hidden in the cell. Buttons and fields in the cell are part
                of the name, and so is a long text. On small screens, the label of the column is
                part of it too.
            </p>
            <p>
                Use <code>aria-check-row-label</code> if the first column doesn't tell the rows
                apart, for example because it only has an icon, or if it tells too much:
                <code>:aria-check-row-label="(row) => `Select ${row.email}`"</code>. Screen readers
                read that value aloud, so don't use one that the table hides. Use it as well if you
                hide the cells of the first column with a class or a style of your own: the browser
                reads a hidden cell for the name, with everything that is hidden in it. The next
                column names the rows if the first one has <code>:visible="false"</code>, or a
                <code>cell-class</code> such as <code>is-hidden-mobile</code>.
            </p>
            <p>
                A server renders <em>Select row 1</em> with the number of the row, counted over all
                pages, and the browser takes over from there. The names work through
                <code>aria-labelledby</code>, so each first cell gets an <code>id</code>, unless
                <code>td-attrs</code> gives it one.
            </p>
            <p>
                A slot called <code>bottom-left</code> is available whenever the table is checkable
                or paginated, you can add anything in there.
            </p>
        </Example>

        <Example :component="ExSearchable" :code="ExSearchableCode" title="Searchable">
            <p>
                You can add search filtering to rows by using the
                <code>searchable</code> prop, and specifying a <code>field</code>
                name.
            </p>
            <b-message type="is-warning">
                This feature is not available on mobile when
                <code>mobile-cards</code>.
            </b-message>
        </Example>

        <Example
            :component="ExPaginationSort"
            :code="ExPaginationSortCode"
            title="Pagination and sorting">
            <p>
                To make a column sortable, add the <code>sortable</code> prop on it and specify a
                <code>field</code> name.
            </p>
            <p>
                You can also use the <code>default-sort</code> prop to determine the default sort
                column and order. The column must be <code>sortable</code> to work. It also applies
                with <code>sort-multiple</code>, unless <code>sort-multiple-data</code> is set.
            </p>
            <p>
                The <code>default-sort-direction</code> prop can be set to determine the default
                sort column direction on the first click.
            </p>
            <p>
                Sortable headers also work with the keyboard: move to one with <kbd>Tab</kbd>, and
                press <kbd>Enter</kbd> or <kbd>Space</kbd>. Screen readers announce the order. To
                take a header out of the tab order, return <code>{ tabindex: -1 }</code> from its
                <code>th-attrs</code>.
            </p>
            <p>
                A slot called <code>bottom-left</code> is available whenever the table is checkable
                or paginated, you can add anything in there.
            </p>
        </Example>

        <Example :component="ExSortMultiple" :code="ExSortMultipleCode" title="Sorting multiple">
            <p>To sort on additional columns, use <code>sort-multiple</code> is enabled</p>
            <p>
                Use <code>$refs.YOURREF.resetMultiSorting()</code> to reset the current multi column
                sorting
            </p>
            <p>
                Use <code>sort-multiple-data</code> prop together with
                <code>backend-sorting</code> if you want to use a custom sorting priority
            </p>
            <p>
                Use <code>sort-multiple-key</code> prop if you only want to enable multi column
                sorting when it is in combination with a key. Use value <code>null</code> to have it
                always enabled (default if not specified)
            </p>
        </Example>

        <Example :component="ExDetailedRow" :code="ExDetailedRowCode" title="Detailed rows">
            <p>
                You can have detailed rows by adding a <code>detail</code> named scoped slot and the
                <code>detailed</code> prop.
            </p>
            <p>
                You can also toggle row detail programmatically using
                <code>toggleDetails</code> method by ref or by default slot and
                <code>:show-detail-icon="false"</code> if you want to hide chevron icon.
            </p>
            <p>The chevron icon also works with <kbd>Enter</kbd> and <kbd>Space</kbd>.</p>
        </Example>

        <Example
            :component="ExCustomDetailedRow"
            :code="ExCustomDetailedRowCode"
            title="Custom Detailed rows">
            <p>
                You can add anything you like into the <code>detail</code> named scoped by providing
                the <code>customDetailRow</code> prop to the table.
            </p>
            <b-message type="is-warning">
                Be cautious when using a custom detailed row and toggling the display of columns, as
                you will have to manage either the content within (with <code>colspan</code>) or the
                columns themselves dependent on the content displayed.
            </b-message>
        </Example>

        <Example :component="ExRowStatus" :code="ExRowStatusCode" title="Row status">
            <p>
                Use the <code>row-class</code> prop to return a class name. It's a function that
                receives <code>row</code> and <code>index</code> parameters.
            </p>
            <p>Note that <strong>you have to style the class yourself</strong>.</p>
            <p>
                Bulma's color classes, such as <code>is-danger</code>, work without styles of your
                own. In rows and cells with one of them, and in the selected row, the focus outline
                of checkboxes, radios and switches doesn't use your
                <code>--bulma-focus-*</code> color, which could be hard to see there. It has the
                text color of the row instead: <code>--bulma-table-color</code>, or
                <code>--bulma-table-row-active-color</code> in the selected row. With
                <code>is-text</code>, it is <code>--bulma-scheme-main</code>.
            </p>
        </Example>

        <Example :component="ExCustomHeaders" :code="ExCustomHeadersCode" title="Custom headers">
            <p>
                By adding a scoped slot named <code>header</code> to a table column you can
                customize its header. Use the <code>meta</code> prop on column to pass anything you
                may need.
            </p>
        </Example>

        <Example :component="ExSubheadings" :code="ExSubheadingsCode" title="Subheadings">
            <p>
                Use the <code>subheading</code> prop on columns to add subheadings. This is
                particularly useful to display a summary when dealing with long tables.
            </p>
            <p>
                By adding a slot named <code>subheading</code> to a table column you can customize
                its subheading.
            </p>
        </Example>

        <Example :component="ExSticky" :code="ExStickyCode" title="Sticky Headers and Columns">
            <p>
                Use the <code>sticky-header</code> prop to show a scrolling table with fixed
                headers.
            </p>
            <p>
                Use the <code>sticky</code> prop on column to show a scrolling table with a fixed
                column.
            </p>
            <p>
                The default height is <code>300px</code> but you can overwrite it using
                <code>height</code> prop or <code>$table-sticky-header-height</code> Sass variable.
            </p>
        </Example>

        <Example :component="ExScrollable" :code="ExScrollableCode" title="Wide tables">
            <p>
                A table that is wider than its box scrolls sideways on small screens. Add
                <code>scrollable</code> to get this on every screen. Tables with a
                <code>sticky</code> column always do it.
            </p>
            <p>
                If nothing in the table takes the focus, the box itself can be reached with
                <kbd>Tab</kbd>, and scrolled with the arrow keys. Its name for screen readers is the
                <code>caption</code> of the table, or else the text <code>table.scrollArea</code>.
            </p>
            <b-message type="is-info">
                <ul>
                    <li>
                        The box cuts off what opens over its edge, for example a menu in the last
                        row. Add <code>append-to-body</code> to dropdowns, pickers and tooltips in
                        the cells.
                    </li>
                    <li>
                        A header that your own styles keep at the top of the page stays in the box.
                        Use <code>sticky-header</code> and <code>height</code> instead.
                    </li>
                </ul>
            </b-message>
        </Example>

        <Example :component="ExToggleColumns" :code="ExToggleColumnsCode" title="Toggle columns">
            <b-message type="is-danger">
                Always use the <code>visible</code> prop to hide/show columns, and
                <strong>NOT</strong> <code>v-if</code> or <code>v-show</code>.
            </b-message>
        </Example>

        <Example :component="ExFooter" :code="ExFooterCode" title="Footer" />

        <Example :component="ExAsyncData" :code="ExAsyncDataCode" title="Async data">
            <p>
                Use <code>backend-sorting</code> and <code>backend-pagination</code> props to let
                those tasks to the backend, then manage it with <code>page-change</code> and
                <code>sort</code> events.
            </p>
            <p>
                <small
                    >Data from Buefy's public mock API (<a
                        href="https://buefy.org/api/v1/throwbacks.json"
                        target="_blank"
                        >buefy.org/api/v1/throwbacks.json</a
                    >, fictional sample data).</small
                >
            </p>
        </Example>

        <Example
            :component="ExDraggableRows"
            :code="ExDraggableRowsCode"
            title="Draggable rows/columns">
            <p>
                Use <code>draggable</code>/<code>draggable-column</code> prop to allow rows and
                columns to be draggable. Manage dragging using
                <code>dragstart</code>/<code>columndragstart</code>, <code>dragover</code>/<code
                    >columndragover</code
                >
                and <code>drop</code>/<code>columndrop</code> events
            </p>
            <b-message type="is-info">
                You have to <strong>double-tap and hold</strong> a row to start dragging the row on
                touch devices.
            </b-message>
        </Example>

        <Example :component="ExTypedRows" :code="ExTypedRowsCode" title="Typed rows">
            <p>
                In TypeScript, the <code>row</code> of a slot or an event has the type
                <code>any</code>, so a misspelled field isn't an error. Vue can't pass the type of
                <code>data</code> on to the columns.
            </p>
            <p>
                Give <code>row</code> a type where you use it, and <code>vue-tsc</code> and your
                editor find such mistakes. The <code>detail</code> slot works the same way. This
                needs <code>lang="ts"</code> on the <code>&lt;script&gt;</code> of your component.
            </p>
            <p>
                TypeScript doesn't compare this type with <code>data</code>, or check the name in
                <code>field</code>. Use the same type for your data, as in this example.
            </p>
        </Example>

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { BMessage } from 'buefy'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/table'
import variables from './variables/table'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExSandbox from './examples/ExSandbox.vue'
import ExSandboxCode from './examples/ExSandbox.vue?raw'

import ExSelection from './examples/ExSelection.vue'
import ExSelectionCode from './examples/ExSelection.vue?raw'

import ExCheckable from './examples/ExCheckable.vue'
import ExCheckableCode from './examples/ExCheckable.vue?raw'

import ExSearchable from './examples/ExSearchable.vue'
import ExSearchableCode from './examples/ExSearchable.vue?raw'

import ExSortMultiple from './examples/ExSortMultiple.vue'
import ExSortMultipleCode from './examples/ExSortMultiple.vue?raw'

import ExPaginationSort from './examples/ExPaginationSort.vue'
import ExPaginationSortCode from './examples/ExPaginationSort.vue?raw'

import ExDetailedRow from './examples/ExDetailedRow.vue'
import ExDetailedRowCode from './examples/ExDetailedRow.vue?raw'

import ExCustomDetailedRow from './examples/ExCustomDetailedRow.vue'
import ExCustomDetailedRowCode from './examples/ExCustomDetailedRow.vue?raw'

import ExRowStatus from './examples/ExRowStatus.vue'
import ExRowStatusCode from './examples/ExRowStatus.vue?raw'

import ExCustomHeaders from './examples/ExCustomHeaders.vue'
import ExCustomHeadersCode from './examples/ExCustomHeaders.vue?raw'

import ExSubheadings from './examples/ExSubheadings.vue'
import ExSubheadingsCode from './examples/ExSubheadings.vue?raw'

import ExSticky from './examples/ExSticky.vue'
import ExStickyCode from './examples/ExSticky.vue?raw'

import ExScrollable from './examples/ExScrollable.vue'
import ExScrollableCode from './examples/ExScrollable.vue?raw'

import ExToggleColumns from './examples/ExToggleColumns.vue'
import ExToggleColumnsCode from './examples/ExToggleColumns.vue?raw'

import ExFooter from './examples/ExFooter.vue'
import ExFooterCode from './examples/ExFooter.vue?raw'

import ExAsyncData from './examples/ExAsyncData.vue'
import ExAsyncDataCode from './examples/ExAsyncData.vue?raw'

import ExDraggableRows from './examples/ExDraggableRows.vue'
import ExDraggableRowsCode from './examples/ExDraggableRows.vue?raw'

import ExTypedRows from './examples/ExTypedRows.vue'
import ExTypedRowsCode from './examples/ExTypedRows.vue?raw'

export default defineComponent({
    components: {
        ApiView,
        BMessage,
        Example,
        VariablesView,
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExSandbox,
                ExSelection,
                ExCheckable,
                ExSearchable,
                ExSortMultiple,
                ExPaginationSort,
                ExDetailedRow,
                ExCustomDetailedRow,
                ExRowStatus,
                ExCustomHeaders,
                ExSubheadings,
                ExSticky,
                ExScrollable,
                ExToggleColumns,
                ExFooter,
                ExAsyncData,
                ExDraggableRows,
                ExTypedRows,
            }),
            ExSimpleCode,
            ExSandboxCode,
            ExSelectionCode,
            ExCheckableCode,
            ExSearchableCode,
            ExSortMultipleCode,
            ExPaginationSortCode,
            ExDetailedRowCode,
            ExCustomDetailedRowCode,
            ExRowStatusCode,
            ExCustomHeadersCode,
            ExSubheadingsCode,
            ExStickyCode,
            ExScrollableCode,
            ExToggleColumnsCode,
            ExFooterCode,
            ExAsyncDataCode,
            ExDraggableRowsCode,
            ExTypedRowsCode,
        }
    },
})
</script>
