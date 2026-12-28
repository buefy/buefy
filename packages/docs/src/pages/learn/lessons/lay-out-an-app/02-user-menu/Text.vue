<template>
    <div class="content">
        <p>Selma is signed in, but nothing on the page lets her sign out.</p>
        <p>
            Most apps keep it behind the user's name, together with the profile.
            <code>BDropdown</code> opens such a small menu from a button.
        </p>

        <h2>Your task</h2>
        <p>Add a menu for Selma at the end of the navbar.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/components/AppNavbar.vue</code> and replace the import with this:
                </p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>
                    In the <code>end</code> slot, after <code>&lt;/b-navbar-item&gt;</code>, add the
                    menu:
                </p>
                <CodeView :code="menuCode" expanded />
                <p>
                    The <code>trigger</code> slot is what opens the menu. It gets
                    <code>active</code>, so the button can tell whether the menu is open, and
                    <code>aria-expanded</code> passes that on: a screen reader says “expanded” or
                    “collapsed” after “Selma”.
                </p>
                <p>
                    <code>BDropdown</code> puts the button inside an element that is a tab stop too.
                    <code>:trigger-tabindex="-1"</code> removes that stop, so <kbd>Tab</kbd> stops
                    there only once.
                </p>
            </li>
            <li>
                <p>
                    When <kbd>Esc</kbd> closes the menu, the focus should be back on the button.
                    Otherwise people without a mouse start again at the top of the page.
                    <code>BDropdown</code> leaves that to you, so add a function at the end of the
                    script:
                </p>
                <CodeView :code="closeCode" lang="typescript" expanded />
                <p>
                    If the menu is closed already, the function does nothing, and
                    <kbd>Esc</kbd> folds the navbar.
                </p>
            </li>
            <li>
                <p>
                    Connect the function. The new <code>&lt;div class="navbar-item"&gt;</code> gets
                    <code>@keyup.esc="closeMenu"</code>. Its <code>&lt;b-dropdown&gt;</code> gets
                    <code>ref="menu"</code>, and the <code>&lt;b-button&gt;</code> in the trigger
                    gets <code>ref="trigger"</code>. Through such a ref, the script reaches the
                    component itself, with its <code>isActive</code> and its <code>toggle()</code>.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Open the navbar if it is folded, and click “Selma”. “Profile” and “Sign out”
                appear.</LearnCheck
            >
            <LearnCheck
                >Click “Sign out”. The menu closes, and a message says “You are signed
                out.”</LearnCheck
            >
            <LearnCheck
                >Click next to the heading “All throwbacks”, and open the navbar again if it is
                folded. Press <kbd>Tab</kbd> until “Selma” has the focus, then <kbd>Enter</kbd>. The
                menu opens with the focus on “Profile”, and <kbd>↓</kbd> moves to “Sign
                out”.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Esc</kbd>. The menu closes, the navbar stays as it is, and “Selma” has
                the focus again.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If <kbd>Esc</kbd> also folds the navbar, <code>stopPropagation()</code> is missing
                in <code>closeMenu()</code>. If it does nothing, compare the start of the menu:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { ref } from 'vue'
import {
    BButton,
    BDropdown,
    BDropdownItem,
    BNavbar,
    BNavbarItem,
    useToast,
} from 'buefy'

const toast = useToast()`

const menuCode = `<div class="navbar-item">
    <b-dropdown
        position="is-bottom-left"
        aria-role="menu"
        :trigger-tabindex="-1">
        <template #trigger="{ active }">
            <b-button
                icon-left="account"
                icon-right="menu-down"
                :aria-expanded="active">
                Selma
            </b-button>
        </template>
        <b-dropdown-item
            aria-role="menuitem"
            @click="toast.open('This is your profile.')">
            Profile
        </b-dropdown-item>
        <b-dropdown-item
            aria-role="menuitem"
            @click="toast.open('You are signed out.')">
            Sign out
        </b-dropdown-item>
    </b-dropdown>
</div>`

const closeCode = `const menu = ref<InstanceType<typeof BDropdown>>()
const trigger = ref<InstanceType<typeof BButton>>()

function closeMenu(event: KeyboardEvent) {
    if (!menu.value?.isActive) return
    event.stopPropagation()
    menu.value.toggle()
    trigger.value?.$el.focus()
}`

const hintCode = `<div class="navbar-item" @keyup.esc="closeMenu">
    <b-dropdown
        ref="menu"
        ...`
</script>
