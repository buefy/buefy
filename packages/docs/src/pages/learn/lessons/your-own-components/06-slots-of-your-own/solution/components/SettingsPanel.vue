<template>
    <div class="card">
        <header class="card-header">
            <h2 class="card-header-title"><slot name="title" /></h2>
        </header>
        <div class="card-content">
            <slot />
        </div>
        <footer v-if="$slots.actions" class="card-footer p-4">
            <div class="buttons">
                <slot name="actions" />
            </div>
        </footer>
    </div>
</template>
