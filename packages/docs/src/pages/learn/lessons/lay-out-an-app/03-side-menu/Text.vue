<template>
    <div class="content">
        <p>
            “All throwbacks” is the only page you can get to. A real app has more, often in a menu
            at the side. A phone has no room for that, so there it moves into a drawer that a button
            opens.
        </p>
        <p>Both show the same menu, so it's a component of its own, <code>AppMenu</code>.</p>

        <h2>Your task</h2>
        <p>Build the menu, and put it beside the table and in a drawer.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/components/AppMenu.vue</code> and add this at the top of the
                    script:
                </p>
                <CodeView :code="importCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Replace the <code>&lt;a&gt;</code> with this menu:</p>
                <CodeView :code="menuCode" expanded />
                <p>
                    The <code>&lt;nav&gt;</code> that holds the menu has
                    <code>aria-label="Pages"</code>, so that it doesn't sound like the navbar in a
                    screen reader.
                </p>
            </li>
            <li>
                <p>
                    Open <code>src/App.vue</code> and replace all that is in the script with this:
                </p>
                <CodeView :code="scriptCode" lang="typescript" expanded />
                <p>
                    <code>watch</code> moves the focus to the first link when the drawer opens, and
                    later back to the button. <code>keepFocus</code> sends <kbd>Tab</kbd> from the
                    drawer's last button to its first link.
                </p>
            </li>
            <li>
                <p>Replace the heading and the table with two columns:</p>
                <CodeView :code="columnsCode" expanded />
                <p>
                    <code>is-hidden-mobile</code> hides the menu below 769 pixels. It's one of
                    Bulma's classes, like the columns.
                </p>
            </li>
            <li>
                <p>
                    Add the button above the columns, right below
                    <code>&lt;main class="section"&gt;</code>:
                </p>
                <CodeView :code="buttonCode" expanded />
                <p>And add the drawer below <code>&lt;/main&gt;</code>:</p>
                <CodeView :code="drawerCode" expanded />
            </li>
            <li>
                <p>
                    Nobody should get behind the open drawer. Add
                    <code>:inert="isDrawerOpen || undefined"</code> to
                    <code>&lt;AppNavbar /&gt;</code> and to
                    <code>&lt;main class="section"&gt;</code>. Then clicks, keys and screen readers
                    skip what is inside. <code>|| undefined</code> leaves the attribute out while
                    the drawer is closed. Older versions of Vue would write
                    <code>inert="false"</code> on the server, and that closes the page off too.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >Click “Favorites” in the menu, or first “Pages” if you see that button. The heading
                changes, and “Favorites” is marked in the menu.</LearnCheck
            >
            <LearnCheck
                >Make the result narrow: zoom in with <kbd>Ctrl</kbd> and <kbd>+</kbd>, or make the
                window smaller. The menu goes away and the button “Pages” appears.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until “Pages” has the focus, then <kbd>Enter</kbd>. The drawer
                opens, and its first link has the focus.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until “Close” has the focus, and once more. The first link has
                it again.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Esc</kbd>. The drawer closes, and “Pages” has the focus
                again.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the drawer opens but the focus stays behind, look for
                <code>ref="drawer"</code> and <code>ref="opener"</code>:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <h2>What a real app adds</h2>
        <p>
            Only the heading changes, because this small app has no router. With Vue Router, a
            <code>BMenuItem</code> takes <code>tag="router-link"</code> and <code>to</code>, and the
            whole page changes.
        </p>
        <p>
            A real app also closes the drawer when the window gets wide, with
            <code>matchMedia</code>. Here the drawer stays, and “Pages” is no longer there to take
            the focus back.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const importCode = `import { BMenu, BMenuItem, BMenuList } from 'buefy'`

const menuCode = `<b-menu>
    <b-menu-list label="Pages">
        <b-menu-item
            v-for="name in pages"
            :key="name"
            href="#"
            :label="name"
            :model-value="name === page"
            :aria-current="name === page ? 'page' : undefined"
            @click.prevent="$emit('choose', name)" />
    </b-menu-list>
</b-menu>`

const scriptCode = `import { nextTick, ref, watch } from 'vue'
import { BButton, BSidebar } from 'buefy'
import AppMenu from './components/AppMenu.vue'
import AppNavbar from './components/AppNavbar.vue'
import ThrowbackTable from './components/ThrowbackTable.vue'

const page = ref('All throwbacks')
const isDrawerOpen = ref(false)
const opener = ref<InstanceType<typeof BButton>>()
const drawer = ref<HTMLElement>()

watch(isDrawerOpen, async (isOpen) => {
    await nextTick()
    if (isOpen) drawer.value?.querySelector('a')?.focus()
    else opener.value?.$el.focus()
})

function keepFocus(event: KeyboardEvent) {
    const stops = drawer.value!.querySelectorAll<HTMLElement>('a, button')
    const first = stops[0]
    const last = stops[stops.length - 1]
    if (document.activeElement !== (event.shiftKey ? first : last)) return
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
}

function choose(name: string) {
    page.value = name
    isDrawerOpen.value = false
}`

const columnsCode = `<div class="columns">
    <div class="column is-3 is-hidden-mobile">
        <AppMenu :page="page" @choose="choose" />
    </div>
    <div class="column">
        <h1 class="title">{{ page }}</h1>
        <ThrowbackTable />
    </div>
</div>`

const buttonCode = `<b-button
    ref="opener"
    class="is-hidden-tablet mb-4"
    icon-left="menu"
    :aria-expanded="isDrawerOpen"
    @click="isDrawerOpen = true">
    Pages
</b-button>`

const drawerCode = `<b-sidebar v-model="isDrawerOpen" fullheight overlay>
    <div ref="drawer" class="p-4" @keydown.tab="keepFocus">
        <AppMenu :page="page" @choose="choose" />
        <b-button class="mt-4" @click="isDrawerOpen = false">
            Close
        </b-button>
    </div>
</b-sidebar>`

const hintCode = `<b-sidebar v-model="isDrawerOpen" fullheight overlay>
    <div ref="drawer" class="p-4" @keydown.tab="keepFocus">
        ...`
</script>
