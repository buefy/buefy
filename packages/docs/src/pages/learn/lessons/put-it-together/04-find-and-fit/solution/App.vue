<script setup lang="ts">
import { computed, h, nextTick, ref } from 'vue'
import {
    BButton,
    BField,
    BInput,
    BModal,
    BTable,
    BTableColumn,
    BTag,
    BThemeSwitcher,
    useSnackbar,
    useToast,
} from 'buefy'
import MemberForm from './components/MemberForm.vue'
import { useConfirm } from './composables/useConfirm'
import { crew } from './data'
import type { Member } from './data'

const members = ref<Member[]>(crew)

const roleTypes: Record<string, string> = {
    Host: 'is-info',
    Producer: 'is-success',
    Engineer: 'is-warning',
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeZone: 'UTC',
})

const toast = useToast()
const isAdding = ref(false)
const addButton = ref<InstanceType<typeof BButton>>()

function add(member: Pick<Member, 'name' | 'email' | 'role'>) {
    // Dates in Sweden look like 2026-12-27, as in the data
    const joined = new Date().toLocaleDateString('sv')
    members.value.push({ ...member, id: Date.now(), joined })
    search.value = ''
    isAdding.value = false
    // A name with HTML in it stays text, because of the array
    toast.open({ message: [`${member.name} is on the crew.`] })
}

const ask = useConfirm()
const snackbar = useSnackbar()
const removed = ref<number[]>([])
const present = computed(() =>
    members.value.filter(({ id }) => !removed.value.includes(id)),
)

async function remove({ id, name }: Member) {
    if (!(await ask(`Remove ${name} from the crew?`))) return

    removed.value.push(id)
    snackbar.open({
        message: h('div', { class: 'text' }, `${name} is removed.`),
        actionText: 'Undo',
        duration: 10000,
        queue: false,
        onAction: () => {
            removed.value = removed.value.filter((other) => other !== id)
        },
        onClose: async () => {
            if (document.activeElement !== undo) return
            await nextTick()
            const row = document.getElementById(`remove-${id}`)
            ;(row ?? addButton.value?.$el).focus()
        },
    })

    await nextTick()
    const undo = document.querySelector<HTMLElement>('.snackbar button')
    undo?.focus()
}

const search = ref('')
const found = computed(() => {
    const part = search.value.trim().toLowerCase()
    return present.value.filter(({ name }) => name.toLowerCase().includes(part))
})
</script>

<template>
    <header class="hero is-link is-small">
        <div class="hero-body">
            <div class="columns is-vcentered">
                <div class="column">
                    <h1 class="title">Radio Saltmarsh</h1>
                    <p class="subtitle">On air since 2016, run by volunteers</p>
                </div>
                <div class="column is-narrow">
                    <b-theme-switcher />
                </div>
            </div>
        </div>
    </header>

    <main class="section">
        <h2 class="title is-4">The crew</h2>
        <div class="columns is-align-items-flex-end">
            <div class="column">
                <b-field label="Search by name">
                    <b-input v-model="search" type="search" icon="magnify" />
                </b-field>
            </div>
            <div class="column is-narrow">
                <b-button
                    ref="addButton"
                    type="is-link"
                    icon-left="plus"
                    expanded
                    @click="isAdding = true">
                    Add somebody
                </b-button>
            </div>
        </div>
        <p class="mb-4" role="status">
            {{ found.length }} of {{ present.length }} people
        </p>
        <b-table :data="found" default-sort="joined">
            <b-table-column v-slot="{ row }" field="name" label="Name" sortable>
                <div>
                    <strong>{{ row.name }}</strong>
                    <br />
                    {{ row.email }}
                </div>
            </b-table-column>
            <b-table-column v-slot="{ row }" field="role" label="Role">
                <b-tag :type="roleTypes[row.role]">{{ row.role }}</b-tag>
            </b-table-column>
            <b-table-column
                v-slot="{ row }"
                field="joined"
                label="Joined"
                sortable>
                {{ dateFormat.format(new Date(row.joined)) }}
            </b-table-column>
            <b-table-column v-slot="{ row }" label="Remove">
                <b-button
                    :id="`remove-${row.id}`"
                    icon-left="delete"
                    :aria-label="`Remove ${row.name}`"
                    @click="remove(row)" />
            </b-table-column>
            <template #empty>
                <p class="has-text-centered">
                    {{
                        search
                            ? 'Nobody has that name.'
                            : 'No crew yet. Who will be the first?'
                    }}
                </p>
            </template>
        </b-table>

        <b-modal
            v-model="isAdding"
            :width="480"
            :auto-focus="false"
            aria-role="dialog"
            aria-modal
            aria-label="Add to the crew"
            close-button-aria-label="Close"
            @after-leave="addButton?.$el.focus()">
            <MemberForm @save="add" @cancel="isAdding = false" />
        </b-modal>
    </main>
</template>
