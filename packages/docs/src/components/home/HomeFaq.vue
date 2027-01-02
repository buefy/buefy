<template>
    <section class="faq-section">
        <div class="container">
            <h2 class="faq-title">Frequently Asked Questions</h2>
            <div class="faq-list">
                <b-collapse
                    v-for="(item, index) in faq"
                    :key="index"
                    class="faq-item"
                    animation="slide"
                    :model-value="openItems[index]"
                    :aria-id="'faq-item-' + index"
                    @update:model-value="openItems[index] = $event">
                    <template #trigger="props">
                        <button
                            type="button"
                            class="faq-header"
                            :aria-expanded="props.open"
                            :aria-controls="'faq-item-' + index">
                            <span class="faq-question">{{ item.question }}</span>
                            <b-icon
                                class="faq-chevron"
                                :icon="props.open ? 'chevron-up' : 'chevron-down'" />
                        </button>
                    </template>
                    <div class="faq-body">
                        <p>
                            {{ item.answer.replace('{install}', command) }}
                            <template v-if="item.page">
                                See
                                <router-link :to="item.page.path">{{
                                    item.page.title
                                }}</router-link>.
                            </template>
                        </p>
                        <div v-if="item.code" class="code-block">
                            <pre><code>{{ item.code }}</code></pre>
                            <CopyButton :text="item.code" />
                        </div>
                        <p v-if="item.note">{{ item.note }}</p>
                    </div>
                </b-collapse>
            </div>
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BCollapse, BIcon } from 'buefy'
import CopyButton from '@/components/CopyButton.vue'
import { usePackageManager } from '@/composables/usePackageManager'
import faq from '@/data/homeFaq'

export default defineComponent({
    name: 'HomeFaq',
    components: { BCollapse, BIcon, CopyButton },
    data() {
        return {
            faq,
            openItems: faq.map(() => false) as boolean[],
        }
    },
    computed: {
        command: () => usePackageManager().commandFor('npm install buefy'),
    },
})
</script>
