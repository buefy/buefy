<template>
    <div class="content">
        <p>
            Open the select. There are tickets for students and for people at home, and the form hid
            them until now. Then tick the parking space: nobody asks which car it's for.
        </p>
        <p>
            The form books a place in a workshop. During this track it grows to three steps, and
            each one is checked before the next opens. First, two better ways to choose.
        </p>

        <h2>Your task</h2>
        <p>Show all tickets at once, and ask for the license plate when it is needed.</p>
        <ol>
            <li>
                <p>Replace the <code>&lt;b-select&gt;</code> and all that is in it with this:</p>
                <CodeView :code="radiosCode" expanded />
                <p>
                    In the import, replace <code>BSelect</code> with <code>BRadio</code>. The same
                    <code>name</code> makes the three one group, and <code>native-value</code> is
                    what <code>ticket</code> gets. The field's label names the group, so a screen
                    reader says “Ticket” before the first choice.
                </p>
                <p>Radio buttons suit up to five choices. With more, a select takes less room.</p>
            </li>
            <li>
                <p>
                    Turn the check box into a switch: change <code>b-checkbox</code> to
                    <code>b-switch</code> in both tags, and <code>BCheckbox</code> to
                    <code>BSwitch</code> in the import.
                </p>
                <p>
                    People expect a switch to change something at once, and in the next step it
                    does. When nothing happens until the form is sent, use a check box.
                </p>
            </li>
            <li>
                <p>
                    Add <code>plate: '',</code> below <code>parking</code> in the script. Then add
                    this below the switch's field:
                </p>
                <CodeView :code="plateCode" expanded />
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Click “Student”. Under “Booking data”, <code>ticket</code> changes to
                <code>"student"</code>.
            </LearnCheck>
            <LearnCheck>
                Click next to the title, press <kbd>Tab</kbd> until a ticket has the focus, then
                press an arrow key. The choice moves, and <code>ticket</code> with it.
            </LearnCheck>
            <LearnCheck>
                Under “Booking data”, <code>plate</code> is there from the start, and empty. Press
                <kbd>Tab</kbd> until the switch has the focus, then <kbd>Space</kbd>: a field for
                the license plate opens. Type something in it, and <code>plate</code> shows it.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                If the arrow keys do nothing, compare the <code>name</code> of the three radio
                buttons. It must be the same.
            </p>
        </details>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const radiosCode = `<div class="radios">
    <b-radio
        v-model="booking.ticket"
        name="ticket"
        native-value="full">
        Full price
    </b-radio>
    <b-radio
        v-model="booking.ticket"
        name="ticket"
        native-value="student">
        Student
    </b-radio>
    <b-radio
        v-model="booking.ticket"
        name="ticket"
        native-value="online">
        Online
    </b-radio>
</div>`

const plateCode = `<b-field
    v-if="booking.parking"
    label="License plate">
    <b-input v-model="booking.plate" />
</b-field>`
</script>
