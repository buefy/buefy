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
                <p>
                    Then, in the <code>end</code> slot, add the menu after
                    <code>&lt;/b-navbar-item&gt;</code>:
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
                    there only once. Since Buefy 3.6, the focus goes back to “Selma” when
                    <kbd>Esc</kbd> closes the menu.
                </p>
            </li>
            <li>
                <p>
                    The menu opens, but its items do nothing yet. Add <code>useToast</code> to the
                    import, and this below it:
                </p>
                <CodeView :code="toastCode" lang="typescript" expanded />
                <p>
                    Give “Sign out” <code>@click="toast.open('You are signed out.')"</code>, and
                    “Profile” <code>@click="toast.open('This is your profile.')"</code>. A click
                    also closes the menu.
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
                If the menu closes but no message appears, the <code>@click</code> is missing or in
                the wrong place. It belongs on the item, before the <code>&gt;</code>:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import {
    BButton,
    BDropdown,
    BDropdownItem,
    BNavbar,
    BNavbarItem,
} from 'buefy'`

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
        <b-dropdown-item>Profile</b-dropdown-item>
        <b-dropdown-item>Sign out</b-dropdown-item>
    </b-dropdown>
</div>`

const toastCode = `const toast = useToast()`

const hintCode = `<b-dropdown-item @click="toast.open('You are signed out.')">
    Sign out
</b-dropdown-item>`
</script>
