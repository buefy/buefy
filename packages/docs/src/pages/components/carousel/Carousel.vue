<template>
    <div>
        <div class="content">
            <blockquote>
                Because images can take a few seconds to load (or not at all), use the
                <code>image</code> container to specify a <strong>precisely sized</strong> container
                so that your layout isn't broken because of image loading or image errors - Bulma
                <a href="https://bulma.io/documentation/elements/image/" target="_blank">image</a>.
            </blockquote>
            <p>
                By default, the slides change by themselves. Most examples set
                <code>autoplay</code> to <code>false</code>, so that nothing moves while you read.
                If your slides move, give readers a way to stop them, such as the
                <em>Autoplay</em> switch in <a href="#custom">Custom</a>.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example title="Custom" :component="ExFull" :code="ExFullCode">
            Turn on <em>Autoplay</em> to let the slides change by themselves, and turn it off to
            stop them. This example uses <code>order</code> to maintain the consistent order while
            the number of items may change.
        </Example>

        <!-- Readers can type the name of any icon -->
        <Example title="Arrow" :component="ExArrow" :code="ExArrowCode" @focusin="loadAllIcons">
            With the keyboard, <kbd>Tab</kbd> reaches the arrows and the indicators, and
            <kbd>Enter</kbd> or <kbd>Space</kbd> activates them. Screen readers call the arrows
            <em>Previous slide</em> and <em>Next slide</em>, unless you set
            <code>aria-previous-label</code> and <code>aria-next-label</code>. See
            <router-link to="/documentation/languages">Languages</router-link> to translate them.
        </Example>

        <Example title="Progress" :component="ExProgress" :code="ExProgressCode" />

        <Example title="Indicator" :component="ExIndicator" :code="ExIndicatorCode" />

        <p class="has-text-centered">
            Some source by <a href="https://picsum.photos/" target="_blank">Picsum</a> and Images
            from <a href="https://unsplash.com/" target="_blank">Unsplash</a>.
        </p>
        <br />

        <Example
            title="Custom Indicators"
            :component="ExCustomIndicator"
            :code="ExCustomIndicatorCode">
            Use the <code>indicators</code> slot to draw each indicator yourself. Its
            <code>i</code> is the index of the slide.
        </Example>

        <Example title="Switch like a gallery" :component="ExGallery" :code="ExGalleryCode">
            <p>
                When there are more than 6 images, add <code>indicator-custom</code>. If you want
                custom indicator to stay big, use <code>is-medium</code> on
                <code>indicator-custom-size</code>.
            </p>
            <p>
                You may also want to add the <code>is-clipped</code> modifier to a containing
                element (usually <code>html</code>) to stop scroll overflow.
            </p>
        </Example>

        <Example title="Carousel List" :component="ExCarouselList" :code="ExCarouselListCode">
            <p>An imposing <strong>carousel list</strong> to showcase viewer something.</p>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.8.9</span>
            </div>
        </Example>

        <Example title="Custom With Card" :component="ExWithCard" :code="ExWithCardCode" />

        <Example title="Custom As indicators" :component="ExWithList" :code="ExWithListCode">
            <p>With <strong>Breakpoint</strong> and <strong>Switch like a Gallery</strong>.</p>
            <p>
                With <code>as-indicator</code>, each slide is a button: <kbd>Tab</kbd> reaches it,
                and <kbd>Enter</kbd> or <kbd>Space</kbd> chooses it. Its name for screen readers is
                the <code>alt</code> of the item, or else its number. With the <code>item</code>
                slot, it is the text in the slot, which should have no links or buttons of its own.
            </p>
        </Example>

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'
import { loadAllIcons } from '@/icons/loadAllIcons'

import api from './api/carousel'
import variables from './variables/carousel'

import ExSimple from './examples/ExSimple.vue'
import ExFull from './examples/ExFull.vue'
import ExArrow from './examples/ExArrow.vue'
import ExProgress from './examples/ExProgress.vue'
import ExIndicator from './examples/ExIndicator.vue'
import ExCustomIndicator from './examples/ExCustomIndicator.vue'
import ExGallery from './examples/ExGallery.vue'
import ExCarouselList from './examples/ExCarouselList.vue'
import ExWithCard from './examples/ExWithCard.vue'
import ExWithList from './examples/ExWithList.vue'

import ExSimpleCode from './examples/ExSimple.vue?raw'
import ExFullCode from './examples/ExFull.vue?raw'
import ExArrowCode from './examples/ExArrow.vue?raw'
import ExProgressCode from './examples/ExProgress.vue?raw'
import ExIndicatorCode from './examples/ExIndicator.vue?raw'
import ExCustomIndicatorCode from './examples/ExCustomIndicator.vue?raw'
import ExGalleryCode from './examples/ExGallery.vue?raw'
import ExCarouselListCode from './examples/ExCarouselList.vue?raw'
import ExWithCardCode from './examples/ExWithCard.vue?raw'
import ExWithListCode from './examples/ExWithList.vue?raw'

export default defineComponent({
    components: {
        ApiView,
        Example,
        VariablesView,
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExFull,
                ExArrow,
                ExIndicator,
                ExProgress,
                ExCustomIndicator,
                ExGallery,
                ExCarouselList,
                ExWithCard,
                ExWithList,
            }),
            ExSimpleCode,
            ExFullCode,
            ExArrowCode,
            ExProgressCode,
            ExIndicatorCode,
            ExCustomIndicatorCode,
            ExGalleryCode,
            ExCarouselListCode,
            ExWithCardCode,
            ExWithListCode,
        }
    },
    methods: { loadAllIcons },
})
</script>
