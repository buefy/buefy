<script setup>
import { ref } from 'vue'
import { DialogProgrammatic as Dialog } from 'buefy'
import { ToastProgrammatic as Toast } from 'buefy'

const isMember = ref(true)

function join() {
    isMember.value = true
    Toast.open('Welcome back!')
}

function leave() {
    Dialog.confirm({
        title: 'Leave the club?',
        message: 'You can join again at any time.',
        confirmText: 'Leave',
        cancelText: 'Stay',
        onConfirm: () => {
            isMember.value = false
            Toast.open('You left the club.')
        },
    })
}
</script>

<template>
    <section class="section">
        <h1 class="title">The chess club</h1>
        <p class="block">
            {{ isMember ? 'You are a member.' : 'You are not a member.' }}
        </p>
        <b-button type="is-primary" @click="isMember ? leave() : join()">
            {{ isMember ? 'Leave the club' : 'Join the club' }}
        </b-button>
    </section>
</template>
