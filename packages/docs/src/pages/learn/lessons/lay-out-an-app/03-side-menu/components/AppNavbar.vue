<script setup lang="ts">
import {
    BButton,
    BDropdown,
    BDropdownItem,
    BNavbar,
    BNavbarItem,
    useToast,
} from 'buefy'

const toast = useToast()
</script>

<template>
    <b-navbar shadow>
        <template #brand>
            <b-navbar-item href="#" class="has-text-weight-bold">
                Throwbacks
            </b-navbar-item>
        </template>
        <template #start>
            <b-navbar-item
                href="#"
                active
                class="has-text-link-invert"
                aria-current="page">
                Home
            </b-navbar-item>
            <b-navbar-item href="#">News</b-navbar-item>
            <b-navbar-item href="#">About</b-navbar-item>
        </template>
        <template #end>
            <b-navbar-item tag="div">
                <b-button type="is-primary">Add a throwback</b-button>
            </b-navbar-item>
            <div class="navbar-item">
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
                        @click="toast.open('This is your profile.')">
                        Profile
                    </b-dropdown-item>
                    <b-dropdown-item @click="toast.open('You are signed out.')">
                        Sign out
                    </b-dropdown-item>
                </b-dropdown>
            </div>
        </template>
    </b-navbar>
</template>
