<template>
    <section>
        <b-navbar>
            <template #brand>
                <b-navbar-item href="#in-a-navbar"> My app </b-navbar-item>
            </template>
            <template #start>
                <b-navbar-item href="#in-a-navbar"> Home </b-navbar-item>
                <b-navbar-item href="#in-a-navbar"> Documentation </b-navbar-item>
            </template>
            <template #end>
                <div class="navbar-item">
                    <b-theme-switcher variant="dropdown" position="is-bottom-left" />
                </div>
            </template>
        </b-navbar>
    </section>
</template>

<script setup lang="ts">
import { BNavbar, BNavbarItem, BThemeSwitcher } from 'buefy'
</script>
