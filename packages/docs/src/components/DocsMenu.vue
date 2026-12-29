<template>
    <nav aria-label="Documentation pages">
        <template v-for="items in menu" :key="items.category">
            <p class="sidebar-label">
                <span
                    v-if="items.categoryIcon"
                    :class="[
                        'sidebar-category-icon',
                        items.categoryColor ? `is-${items.categoryColor}` : '',
                    ]">
                    <b-icon :icon="items.categoryIcon" size="is-small" />
                </span>
                {{ items.category }}
            </p>
            <ul>
                <li v-for="item in normalizedData(items.pages)" :key="item.title">
                    <router-link v-if="item.title" :to="item.path!">
                        <span class="sidebar-menu-text">{{ item.title }}</span>
                        <b-tag v-if="item.isNew" type="is-success"> New! </b-tag>
                        <b-tag v-if="item.isUpdated" type="is-info"> Updated </b-tag>
                        <b-tag v-if="item.isRefactored" type="is-warning"> Refactored </b-tag>
                    </router-link>

                    <!-- submenu -->
                    <template v-else>
                        <p>{{ item.category }}</p>
                        <ul>
                            <li v-for="subItem in normalizedData(item.pages!)" :key="subItem.title">
                                <router-link :to="subItem.path!">
                                    <span class="sidebar-menu-text">{{ subItem.title }}</span>
                                    <b-tag v-if="subItem.isNew" type="is-success"> New! </b-tag>
                                    <b-tag v-if="subItem.isUpdated" type="is-info"> Updated </b-tag>
                                    <b-tag v-if="subItem.isRefactored" type="is-warning">
                                        Refactored
                                    </b-tag>
                                </router-link>
                            </li>
                        </ul>
                    </template>
                </li>
            </ul>
        </template>
    </nav>
</template>

<script setup lang="ts">
import { BIcon, BTag } from 'buefy'

import type { PageTree } from '@/data/menu'
import routes from '@/data/routes'
import type { Route } from '@/data/routes'

/** The list of pages. It is in the sidebar, or in the drawer of `DocsBar.vue` on small screens. */
defineProps<{ menu: PageTree[] }>()

type PageRoute = Partial<PageTree & Route>

const normalizedData = (items: PageTree['pages']): PageRoute[] =>
    items.map((item) => (typeof item === 'string' ? routes[item] : item))
</script>
