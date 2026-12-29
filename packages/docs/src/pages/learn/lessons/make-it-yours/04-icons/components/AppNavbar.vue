<script setup lang="ts">
import { BButton, BNavbar, BNavbarItem, BThemeSwitcher } from 'buefy'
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
                <b-theme-switcher />
            </b-navbar-item>
            <b-navbar-item tag="div">
                <b-button type="is-primary">Sign in</b-button>
            </b-navbar-item>
        </template>
    </b-navbar>
</template>
