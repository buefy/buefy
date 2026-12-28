<template>
    <div class="content">
        <p>
            Every row ends with the word “Delete”, five times the same. A bin would do, and save
            room. But an icon alone isn't clear to everybody, and a screen reader has nothing to
            say.
        </p>
        <p>
            So the word stays behind the icon: as a name for screen readers, and as a tooltip for
            everybody else.
        </p>

        <h2>Your task</h2>
        <p>Add two icons to the bar, and turn “Delete” into an icon.</p>
        <ol>
            <li>
                <p>
                    Open <code>src/App.vue</code>. Add <code>icon="magnify"</code> to the
                    <code>&lt;b-input&gt;</code>, and <code>icon-left="plus"</code> to the button
                    “Add”.
                </p>
                <p>
                    The names are those of Material Design Icons, which Buefy uses unless you set
                    another pack. In your own app you add the icons yourself.
                </p>
            </li>
            <li>
                <p>
                    Open <code>src/components/ThrowbackTable.vue</code> and add
                    <code>BTooltip</code> to the import from <code>'buefy'</code>.
                </p>
            </li>
            <li>
                <p>
                    Replace everything from <code>&lt;b-button</code> to
                    <code>&lt;/b-button&gt;</code> with this:
                </p>
                <CodeView :code="deleteCode" expanded />
                <p>
                    <code>aria-label</code> is the name. It says which row, because five buttons
                    that are all called “Delete” don't help anybody.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck
                >The search shows a magnifier, and “Add” a plus. Each row ends with a
                bin.</LearnCheck
            >
            <LearnCheck
                >Point at a bin. “Delete” and the title of its row appear beside it.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Tab</kbd> until a bin has the focus. The same text appears, without the
                mouse.</LearnCheck
            >
            <LearnCheck
                >Press <kbd>Enter</kbd>. The row is gone, and there are only four
                throwbacks.</LearnCheck
            >
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the tooltip comes only with the mouse, <code>triggers</code> is missing or has no
                colon. Its default is <code>['hover']</code>. It has to be:
            </p>
            <CodeView :code="hintCode" expanded />
        </details>
        <h2>When an icon needs its word</h2>
        <p>
            A phone has no mouse to point with, so few people see the tooltip there. Most know a
            bin. For anything they might not know, or that matters more, keep the word beside the
            icon.
        </p>
        <p>
            With that, the page looks like yours: its color, its dark theme, its sizes and its
            icons.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const deleteCode = `<b-tooltip
    :label="\`Delete \${row.title}\`"
    position="is-left"
    :triggers="['hover', 'focus']">
    <b-button
        size="is-small"
        icon-left="delete"
        :aria-label="\`Delete \${row.title}\`"
        @click="$emit('delete', row.id)" />
</b-tooltip>`

const hintCode = `:triggers="['hover', 'focus']"`
</script>
