<template>
    <b-menu>
        <b-menu-list label="Menu">
            <b-menu-item icon="information-outline" label="Info"></b-menu-item>
            <b-menu-item icon="cog" v-model="isActive" expanded>
                <template #label="props">
                    Administrator
                    <b-icon
                        class="is-pulled-right"
                        :icon="props.expanded ? 'menu-up' : 'menu-down'"></b-icon>
                </template>
                <b-menu-item icon="account" label="Users"></b-menu-item>
                <b-menu-item icon="cellphone-link" label="Devices"></b-menu-item>
                <li>
                    <b-dropdown aria-role="menu" expanded>
                        <template #trigger>
                            <button type="button">
                                <b-icon icon="dots-vertical" size="is-small"></b-icon>
                                Device actions
                            </button>
                        </template>
                        <b-dropdown-item aria-role="menuitem">Action</b-dropdown-item>
                        <b-dropdown-item aria-role="menuitem">Another action</b-dropdown-item>
                        <b-dropdown-item aria-role="menuitem">Something else</b-dropdown-item>
                    </b-dropdown>
                </li>
                <b-menu-item icon="cash-multiple" label="Payments" disabled></b-menu-item>
            </b-menu-item>
            <b-menu-item icon="account" label="My Account">
                <b-menu-item label="Account data"></b-menu-item>
                <b-menu-item label="Addresses"></b-menu-item>
            </b-menu-item>
        </b-menu-list>
        <b-menu-list>
            <b-menu-item
                label="Expo"
                icon="link"
                tag="router-link"
                target="_blank"
                to="/expo"></b-menu-item>
        </b-menu-list>
        <b-menu-list label="Actions">
            <b-menu-item label="Logout"></b-menu-item>
        </b-menu-list>
    </b-menu>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BDropdown, BDropdownItem, BIcon, BMenu, BMenuList, BMenuItem } from 'buefy'

export default defineComponent({
    components: {
        BDropdown,
        BDropdownItem,
        BIcon,
        BMenu,
        BMenuList,
        BMenuItem,
    },
    data() {
        return {
            isActive: true,
        }
    },
})
</script>
