<template>
    <div class="content">
        <p>
            Look for a place to write “I can't eat nuts”. There is none, and none for a photo
            either. But the workshop comes with lunch and name badges. What people can't eat is a
            list, and a photo is a file, so a text field isn't enough.
        </p>

        <h2>Your task</h2>
        <p>Take up to five tags, and one photo that can be removed again.</p>
        <ol>
            <li>
                <p>
                    Import <code>BIcon</code>, <code>BTag</code>, <code>BTaginput</code> and
                    <code>BUpload</code> from <code>'buefy'</code>. Then add this below
                    <code>plate</code> in <code>booking</code>:
                </p>
                <CodeView :code="valuesCode" lang="typescript" expanded />
            </li>
            <li>
                <p>Add the tags at the end of the form:</p>
                <CodeView :code="tagsCode" expanded />
                <p>
                    Buefy calls <code>before-adding</code> for each new tag, and leaves the tag out
                    if the answer is <code>false</code>. There is also <code>maxtags</code>, but it
                    hides the text field after the last tag. Here the field stays, so people can
                    still take a tag back with <kbd>Backspace</kbd>.
                </p>
            </li>
            <li>
                <p>
                    Import <code>ref</code> from <code>'vue'</code>, and add this at the end of the
                    script:
                </p>
                <CodeView :code="photoScript" lang="typescript" expanded />
                <p>Then add the photo below the tags:</p>
                <CodeView :code="photoCode" expanded />
                <p>
                    <code>accept</code> lets only pictures through. Any other file makes
                    <code>BUpload</code> send <code>invalid</code>, and your form has to tell
                    people.
                </p>
            </li>
            <li>
                <p>
                    Below the photo's <code>&lt;/b-field&gt;</code>, show the name of the file in a
                    tag that can be closed:
                </p>
                <CodeView :code="nameCode" expanded />
                <p>
                    The cross goes away together with the name. So <code>removePhoto</code> moves
                    the focus back to the button.
                </p>
            </li>
            <li>
                <p>
                    JSON has no files. To see the photo in the data, add
                    <code>photo: booking.photo?.name,</code> below <code>day</code> in
                    <code>data</code>.
                </p>
            </li>
        </ol>

        <LearnChecks>
            <LearnCheck>
                Type <code>nuts</code> in the food field and press <kbd>Enter</kbd>. It turns into a
                tag. Then press <kbd>Backspace</kbd>: the tag goes away.
            </LearnCheck>
            <LearnCheck> Add six tags. Only five stay. </LearnCheck>
            <LearnCheck>
                Click into the food field, press <kbd>Tab</kbd> once, then <kbd>Space</kbd>. Choose
                a picture: its name appears below the button and under “Booking data”.
            </LearnCheck>
            <LearnCheck>
                Press <kbd>Tab</kbd> until the cross next to the name has the focus, then
                <kbd>Enter</kbd>. The name goes away. Press <kbd>Space</kbd>: you can choose a
                picture again.
            </LearnCheck>
            <LearnCheck>
                Click “Choose a photo”, let the window show all files, and choose one that is not a
                picture. “Choose a picture.” appears in red.
            </LearnCheck>
        </LearnChecks>

        <details class="learn-hint">
            <summary>Hint</summary>
            <p>
                Does the sixth tag stay? Then look at the arrow function in
                <code>:before-adding</code>. It has a colon before it and <code>&lt; 5</code> at its
                end.
            </p>
        </details>

        <p>
            <code>BUpload</code> sends nothing. Your own code has to send the file. Your server then
            has to look inside it, because <code>accept</code> only knows its name and type.
        </p>
    </div>
</template>

<script setup lang="ts">
import { CodeView } from '@/learn/docs'
import { LearnCheck, LearnChecks } from '@/learn/checks'

const valuesCode = `food: [] as string[],
photo: null as File | null,`

const tagsCode = `<b-field
    label="Food I can't eat"
    message="Press Enter after each. Five at most.">
    <b-taginput
        v-model="booking.food"
        :before-adding="() => booking.food.length < 5"
        aria-close-label="Remove" />
</b-field>`

const photoScript = `const photoControl = ref<{ focus(): void }>()
const photoError = ref('')

function removePhoto() {
    booking.photo = null
    photoControl.value?.focus()
}`

const photoCode = `<b-field
    label="Photo for your badge"
    :type="photoError ? 'is-danger' : ''"
    :message="photoError">
    <div class="file">
        <b-upload
            ref="photoControl"
            v-model="booking.photo"
            accept="image/*"
            class="file-label"
            @change="photoError = ''"
            @invalid="photoError = 'Choose a picture.'">
            <span class="file-cta">
                <b-icon class="file-icon" icon="upload" />
                <span>Choose a photo</span>
            </span>
        </b-upload>
    </div>
</b-field>`

const nameCode = `<b-tag
    v-if="booking.photo"
    size="is-medium"
    closable
    aria-close-label="Remove the photo"
    @close="removePhoto">
    {{ booking.photo.name }}
</b-tag>`
</script>
