<template>
    <div>
        <Example :component="ExSimple" :code="ExSimpleCode">
            <p>
                It appears as a modal for tablets and smartphones, more precisely when the screen is
                narrower than <code>$dropdown-mobile-breakpoint</code>. However, dropdowns with
                <code>"hover"</code> trigger won't change its behavior to avoid any malfunction with
                hover. <code>"hover"</code> trigger works like <code>"click"</code> trigger on touch
                devices where hover events do not make sense. <code>"hover"</code> trigger precedes
                <code>"click"</code> trigger.
            </p>
            <p>
                Dropdowns with the <code>"click"</code> or <code>"hover"</code> trigger also open
                <router-link to="#keyboard">with the keyboard</router-link>.
            </p>
        </Example>

        <Example
            :component="ExContentPosition"
            :code="ExContentPositionCode"
            title="Content and position">
            <p>
                Add the <code>custom</code> prop to the item to add
                <strong>any type of content</strong>.
            </p>
            <p>
                Add the <code>:focusable="false"</code> prop to the <code>dropdown-item</code> if
                you don't want it to be focusable. The item around the search field has it, so the
                arrow keys go straight to the field. When a key opens the menu, the focus is in the
                field, and people can type at once. <kbd>↓</kbd> goes from there to the first item,
                and <kbd>↑</kbd> goes back.
            </p>
        </Example>

        <Example :component="ExAutoPosition" :code="ExAutoPositionCode" title="Automatic position">
            <p>
                With <code>is-auto-right</code> or <code>is-auto-left</code>, the dropdown opens
                upward when it doesn't fit below its trigger and there is more room above. Scroll
                the buttons to the bottom of the window to see it. The date, time and color pickers
                accept the same positions.
            </p>
            <p>
                Inside a modal or another container that scrolls, also add
                <code>append-to-body</code>, so that the container doesn't cut the dropdown off.
            </p>
        </Example>

        <Example :component="ExHasLinkDisabled" :code="ExHasLinkDisabledCode" title="Links within">
            <p>
                Add the <code>has-link</code> prop to add a anchor tag / router-link, or
                <code>disabled</code> to disable an item.
            </p>
        </Example>

        <Example :component="ExSplitButton" :code="ExSplitButtonCode" title="Split button">
            <p>
                A button for the usual action, and a Dropdown next to it for the others, joined by a
                <router-link to="/documentation/field">Field</router-link>. The button that only has
                an icon needs an <code>aria-label</code>.
            </p>
        </Example>

        <Example
            :component="ExCustomize"
            :code="ExCustomizeCode"
            title="Customizing with v-model" />

        <Example :component="ExListbox" :code="ExListboxCode" title="As a select replacement">
            <p>
                Use <code>aria-role="listbox"</code> on the dropdown when it replaces a native
                <code>select</code>. Screen readers then say which item is selected. The trigger
                shows only the value here, so <code>aria-label</code> says what the list is for.
            </p>
            <p>
                For items with several levels, see the
                <router-link to="/documentation/tree#tree-in-a-dropdown">
                    tree in a dropdown</router-link
                >. To compare the dropdown with a select, an autocomplete and a taginput, see
                <router-link to="/documentation/select#which-one-do-i-use"
                    >Which one do I use?</router-link
                >
            </p>
        </Example>

        <Example :component="ExCustomizeMultiple" :code="ExCustomizeMultipleCode" title="Multiple">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.6</span>
            </div>
            <p>Add the <code>multiple</code> prop to select one or more item.</p>
        </Example>

        <Example
            :component="ExCustomizeScrollable"
            :code="ExCustomizeScrollableCode"
            title="Scrollable">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.8.18</span>
            </div>
            <p>Add the <code>scrollable</code> prop to make the list scrollable.</p>
            <p>
                When the <code>scrollable</code> prop is set to <code>true</code>, use the
                <code>max-height</code> prop to define the max height of the list.
            </p>
        </Example>

        <section class="example-section">
            <SectionTitle id="keyboard" class="title is-4">Keyboard</SectionTitle>
            <div class="content">
                <p>
                    On the trigger, these keys open a dropdown with the <code>"click"</code> or
                    <code>"hover"</code> trigger. The focus moves into the menu only if a key opened
                    it. In the menu, they work while an item has the focus. A text field or a button
                    inside an item keeps its own keys, and a text field in the trigger keeps its
                    arrow keys.
                </p>
                <p>
                    If the menu starts with a text field, such as a search, <kbd>Enter</kbd>,
                    <kbd>Space</kbd> and <kbd>↓</kbd> open it with the focus in the field. The field
                    keeps its keys, but <kbd>↓</kbd> goes to the first item after it, and
                    <kbd>↑</kbd> on the first item goes back. The field can be outside of the items
                    or in a <code>custom</code> one. Fields that need these keys themselves, such as
                    numbers, dates and autocompletes, keep them.
                </p>
                <p>
                    A search without results yet gets the focus too, if the menu has no other field
                    or button. With one, the menu could also be a form, and the focus stays on the
                    trigger.
                </p>
                <div class="table-container">
                    <table class="table is-fullwidth">
                        <thead>
                            <tr>
                                <th scope="col">Key</th>
                                <th scope="col">On the trigger</th>
                                <th scope="col">In the menu</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="{ keys, trigger, menu } in keyRows" :key="menu">
                                <th scope="row">
                                    <template v-for="(key, index) in keys" :key="key"
                                        ><template v-if="index">, </template
                                        ><kbd>{{ key }}</kbd></template
                                    ><template v-if="!keys.length">A letter or digit</template>
                                </th>
                                <td>{{ trigger }}</td>
                                <td>{{ menu }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p>
                    In a menu with <code>aria-role="listbox"</code>, the selected item counts as the
                    first one when it opens. Disabled items get the focus too, so that people who
                    use a screen reader find them.
                </p>
                <p>
                    With the <code>"contextmenu"</code> trigger, the <kbd>Menu</kbd> key and
                    <kbd>Shift</kbd> + <kbd>F10</kbd> do the same as the right mouse button, and
                    move the focus into the menu. The trigger needs something that can have the
                    focus, such as a button. It gets the focus back when the menu closes.
                </p>
                <p>
                    If the item with the focus goes away while the menu is open, for example in a
                    search, the search field gets the focus. In a menu without one, or after a click
                    or a tap, it is the next item.
                </p>
                <p>
                    With <code>:trap-focus="false"</code>, <kbd>Tab</kbd> after the last item and
                    <kbd>Shift</kbd> + <kbd>Tab</kbd> before the first one close the menu. The focus
                    goes on from there, or back to the trigger with <code>append-to-body</code>. A
                    menu that a click outside can't close stays open.
                </p>
                <p>
                    When you type a name, <kbd>Space</kbd> is a part of it. Half a second after the
                    last letter, it selects the item again.
                </p>
                <p>
                    If your app handles these keys itself, call <code>preventDefault()</code> in a
                    <code>keydown</code> listener on the item, or turn them off with
                    <code>:keyboard-navigation="false"</code>. For all dropdowns, set
                    <code>defaultDropdownKeyboardNavigation</code> to <code>false</code> in the
                    <router-link to="/documentation/constructor-options"
                        >constructor options</router-link
                    >. Then only <kbd>Enter</kbd>, <kbd>Space</kbd>, <kbd>Escape</kbd> and
                    <kbd>Tab</kbd> work, and opening the menu leaves the focus on the trigger.
                </p>
                <p>
                    If your app calls <code>toggle()</code> itself, do it on <code>click</code> or
                    <code>keydown</code>, not on <code>keyup</code>. Selecting an item with
                    <kbd>Enter</kbd> returns the focus to the trigger while the key is still down,
                    so its <code>keyup</code> would open the menu again.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section class="example-section">
            <SectionTitle id="roles-for-screen-readers" class="title is-4"
                >Roles for screen readers</SectionTitle
            >
            <div class="content">
                <p>
                    Set <code>aria-role</code> on the dropdown. It tells screen readers what the
                    menu is for, and the items get the role that fits. Without it, they only read
                    the text of the items.
                </p>
                <div class="table-container">
                    <table class="table is-fullwidth">
                        <thead>
                            <tr>
                                <th scope="col">What the dropdown has</th>
                                <th scope="col">Dropdown</th>
                                <th scope="col">Items</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="{ use, role, itemRole } in roleRows" :key="use">
                                <td>{{ use }}</td>
                                <td>
                                    <code>{{ role }}</code>
                                </td>
                                <td>
                                    <code v-if="itemRole">{{ itemRole }}</code>
                                    <template v-else>—</template>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p>
                    An <code>aria-role</code> on an item wins if it is <code>menuitem</code>,
                    <code>menuitemradio</code>, <code>menuitemcheckbox</code>,
                    <code>listitem</code> or <code>option</code>. With any other value, the item has
                    no role.
                </p>
                <p>
                    Use <code>has-link</code> in a <code>list</code> or a <code>menu</code>, not in
                    a <code>listbox</code>, where screen readers may not announce the link. Text in
                    a <code>listbox</code> that nobody can choose, such as "Logged in as", should be
                    <code>custom</code> with <code>:focusable="false"</code>. Otherwise it counts as
                    an option.
                </p>
                <p>
                    The label or the text of the trigger names a <code>listbox</code> and a
                    <code>dialog</code>. It is read when the menu opens. Set
                    <code>aria-label</code> on the dropdown for another name;
                    <code>aria-labelledby</code> doesn't name the menu. An
                    <code>inline</code> listbox has no trigger, so it needs an
                    <code>aria-label</code>. <code>aria-haspopup</code> on the trigger follows the
                    role too.
                </p>
                <p>
                    To set all of this yourself, use <code>:automatic-roles="false"</code> or, for
                    all dropdowns,
                    <router-link to="/documentation/constructor-options"
                        ><code>defaultDropdownAutomaticRoles</code></router-link
                    >.
                </p>
                <p>
                    The arrow keys and letters work with every role except <code>dialog</code>,
                    whose content has its own keys.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <Example
            :component="ExRenderOnOpen"
            :code="ExRenderOnOpenCode"
            title="Render the content when it opens">
            <p>
                A closed dropdown renders all its items with the page, and a closed Datepicker its
                whole calendar. With <code>render-on-open</code>, the content is rendered when the
                menu opens for the first time. After that it stays, so nothing changes from the
                second opening on. Pages with many menus, pickers or long lists load faster.
            </p>
            <p>
                The work moves to the first opening, which is slower than a later one. On a slow
                phone, that can be a noticeable moment for a picker. With a processor slowed down 4
                times, the first opening of a Datepicker took 155 ms, against 54 ms without
                <code>render-on-open</code>, and 64 ms for the first opening of the next Datepicker.
                Opening one again takes as long as without it. A page with 20 Datepickers loaded in
                453 ms, against 1007 ms.
            </p>
            <p>
                To turn it on for the whole app, set <code>defaultRenderOnOpen</code> in the
                <router-link to="/documentation/constructor-options"
                    >constructor options</router-link
                >, and use <code>:render-on-open="false"</code> where you don't want it. It works in
                Dropdown, Datepicker, Timepicker, Clockpicker, Datetimepicker, Colorpicker, and for
                the options of Autocomplete and Taginput. Inline menus and the native pickers of
                phones always render at once.
            </p>
            <p>It is off by default, because a menu that was never open is different:</p>
            <ul>
                <li>
                    Its content isn't in the HTML, also not in the HTML of a server. Search engines
                    don't find links in such a dropdown. Leave it off for menus that are the
                    navigation of your site.
                </li>
                <li>
                    A <code>ref</code> of your app on something in the menu is empty, and
                    <code>querySelector()</code> finds nothing there. In a listener of
                    <code>active-change</code>, wait for <code>nextTick()</code> first.
                </li>
                <li>
                    Components in the menu aren't created yet. Their <code>mounted</code> hook runs
                    at the first opening, and a native form doesn't send fields that are in there.
                </li>
                <li>
                    A horizontal Field whose only controls are in the menu aligns its label as if it
                    had none.
                </li>
                <li>Tests that look into a closed menu have to open it first.</li>
            </ul>
            <p>
                The value, <code>v-model</code>, validation and the methods of the dropdown and the
                pickers work the same while the menu is closed.
            </p>
        </Example>

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import SectionTitle from '@/components/SectionTitle.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/dropdown'
import variables from './variables/dropdown'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExAutoPosition from './examples/ExAutoPosition.vue'
import ExAutoPositionCode from './examples/ExAutoPosition.vue?raw'

import ExContentPosition from './examples/ExContentPosition.vue'
import ExContentPositionCode from './examples/ExContentPosition.vue?raw'

import ExHasLinkDisabled from './examples/ExHasLinkDisabled.vue'
import ExHasLinkDisabledCode from './examples/ExHasLinkDisabled.vue?raw'

import ExCustomize from './examples/ExCustomize.vue'
import ExCustomizeCode from './examples/ExCustomize.vue?raw'

import ExListbox from './examples/ExListbox.vue'
import ExListboxCode from './examples/ExListbox.vue?raw'

import ExSplitButton from './examples/ExSplitButton.vue'
import ExSplitButtonCode from './examples/ExSplitButton.vue?raw'

import ExCustomizeMultiple from './examples/ExCustomizeMultiple.vue'
import ExCustomizeMultipleCode from './examples/ExCustomizeMultiple.vue?raw'

import ExCustomizeScrollable from './examples/ExCustomizeScrollable.vue'
import ExCustomizeScrollableCode from './examples/ExCustomizeScrollable.vue?raw'

import ExRenderOnOpen from './examples/ExRenderOnOpen.vue'
import ExRenderOnOpenCode from './examples/ExRenderOnOpen.vue?raw'

const keyRows = [
    { keys: ['Enter', 'Space'], trigger: 'Opens, to the first item', menu: 'Selects the item' },
    { keys: ['↓'], trigger: 'Opens, to the first item', menu: 'Next item' },
    { keys: ['↑'], trigger: 'Opens, to the last item', menu: 'Previous item' },
    { keys: ['Home', 'End'], trigger: '—', menu: 'First or last item' },
    { keys: [], trigger: '—', menu: 'Next item that starts with it' },
    {
        keys: ['Menu', 'Shift + F10'],
        trigger: 'Opens a context menu, to the first item',
        menu: '—',
    },
    { keys: ['Escape'], trigger: 'Closes', menu: 'Closes, and returns to the trigger' },
    { keys: ['Tab'], trigger: 'Leaves', menu: 'Next item or control' },
]

const roleRows = [
    { use: 'Actions, such as Edit and Delete', role: 'menu', itemRole: 'menuitem' },
    { use: 'Settings in a menu, with v-model', role: 'menu', itemRole: 'menuitemradio' },
    {
        use: 'Settings in a menu, with v-model and multiple',
        role: 'menu',
        itemRole: 'menuitemcheckbox',
    },
    { use: 'Values to choose from, with v-model', role: 'listbox', itemRole: 'option' },
    { use: 'Links to other pages, with has-link', role: 'list', itemRole: 'listitem' },
    { use: 'Anything else, such as a form', role: 'dialog', itemRole: '' },
]

export default defineComponent({
    components: {
        ApiView,
        Example,
        SectionTitle,
        VariablesView,
    },
    data() {
        return {
            api,
            variables,
            keyRows,
            roleRows,
            ...shallowFields({
                ExSimple,
                ExContentPosition,
                ExAutoPosition,
                ExHasLinkDisabled,
                ExCustomize,
                ExListbox,
                ExSplitButton,
                ExCustomizeMultiple,
                ExCustomizeScrollable,
                ExRenderOnOpen,
            }),
            ExSimpleCode,
            ExContentPositionCode,
            ExAutoPositionCode,
            ExHasLinkDisabledCode,
            ExCustomizeCode,
            ExListboxCode,
            ExSplitButtonCode,
            ExCustomizeMultipleCode,
            ExCustomizeScrollableCode,
            ExRenderOnOpenCode,
        }
    },
})
</script>
