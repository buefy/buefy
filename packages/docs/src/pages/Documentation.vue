<template>
    <article>
        <div class="content">
            <p>
                Buefy (pronounced /ˈbyo͞oˌfī/, like <b>beau-fy</b>) is a library of components for
                <a href="https://vuejs.org" target="_blank">Vue 3</a>, styled with
                <a href="https://bulma.io/" target="_blank">Bulma</a>. It adds the behavior that
                Bulma leaves to you, such as opening a dropdown or picking a date, and it aims to
                stay simple and lightweight.
            </p>
            <ul>
                <li>
                    <router-link to="/documentation/start">Install Buefy</router-link> in your
                    project, or try it from a CDN.
                </li>
                <li>
                    <router-link to="/documentation/change-the-look">Change the look</router-link>
                    with your own colors and shapes, or a ready-made theme.
                </li>
                <li>
                    <router-link to="/documentation/migration">Migrate from Vue 2</router-link>, or
                    read the
                    <a href="https://v2.buefy.org/documentation" target="_blank"
                        >docs of Buefy 0.9 for Vue 2</a
                    >.
                </li>
            </ul>
            <p>
                These pages assume that you know the basics of Vue. If you don't yet, start with the
                <a href="https://vuejs.org/guide/introduction.html" target="_blank"
                    >introduction on the Vue website</a
                >.
            </p>
        </div>

        <SectionTitle id="components" class="title is-4"> Components </SectionTitle>
        <ComponentList />
    </article>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import ComponentList from '@/components/ComponentList.vue'
import SectionTitle from '@/components/SectionTitle.vue'

export default defineComponent({
    components: { ComponentList, SectionTitle },
})
</script>
