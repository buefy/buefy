<template>
    <section>
        <div class="block">
            <b-field grouped group-multiline>
                <div class="control">
                    <b-switch v-model="arrow">Arrow</b-switch>
                </div>
                <div class="control">
                    <b-switch v-model="arrowHover" :disabled="!arrow">Arrow on hover</b-switch>
                </div>
                <div class="control">
                    <b-switch v-model="drag">Drag event</b-switch>
                </div>
                <div class="control">
                    <b-switch v-model="gray" :disabled="opacity">Grayscale</b-switch>
                </div>
                <div class="control">
                    <b-switch v-model="opacity" :disabled="gray">Opacity</b-switch>
                </div>
                <div class="control">
                    <b-switch v-model="repeat">Repeat</b-switch>
                </div>
            </b-field>
            <b-field grouped group-multiline>
                <b-field label="Value">
                    <b-numberinput
                        v-model="values"
                        min="0"
                        :max="items.length - 1"
                        controls-position="compact" />
                </b-field>
                <b-field label="Items to Show">
                    <b-numberinput
                        v-model="perList"
                        min="1"
                        :max="items.length"
                        controls-position="compact" />
                </b-field>
                <b-field label="Items to List">
                    <b-numberinput
                        v-model="increment"
                        min="1"
                        :max="items.length - 1"
                        controls-position="compact" />
                </b-field>
            </b-field>
        </div>
        <b-carousel-list
            v-model="values"
            :data="items"
            :arrow="arrow"
            :arrow-hover="arrowHover"
            :items-to-show="perList"
            :items-to-list="increment"
            :repeat="repeat"
            :has-drag="drag"
            :has-grayscale="gray"
            :has-opacity="opacity" />
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BCarouselList, BField, BNumberinput, BSwitch } from 'buefy'

export default defineComponent({
    components: {
        BCarouselList,
        BField,
        BNumberinput,
        BSwitch,
    },
    data() {
        return {
            arrow: true,
            arrowHover: true,
            drag: true,
            gray: false,
            opacity: false,
            values: 1,
            perList: 4,
            increment: 1,
            repeat: false,
            items: [
                {
                    title: 'Slide 1',
                    alt: 'A laptop on a wooden table, next to a phone and a cup',
                    image: 'https://picsum.photos/id/0/1230/500',
                    srcFallback: 'https://picsum.photos/id/0/1230/500',
                },
                {
                    title: 'Slide 2',
                    alt: 'A person types on a laptop',
                    image: 'https://picsum.photos/id/1/1230/500',
                },
                {
                    title: 'Slide 3',
                    alt: 'A laptop, a notebook and a cup of coffee',
                    image: 'https://picsum.photos/id/2/1230/500',
                },
                {
                    title: 'Slide 4',
                    alt: 'A person holds a phone in front of a laptop',
                    image: 'https://picsum.photos/id/3/1230/500',
                },
                {
                    title: 'Slide 5',
                    alt: 'A person writes in a notebook',
                    image: 'https://picsum.photos/id/4/1230/500',
                },
                {
                    title: 'Slide 6',
                    alt: 'Two hands on the keys of a laptop',
                    image: 'https://picsum.photos/id/5/1230/500',
                },
                {
                    title: 'Slide 7',
                    alt: 'A laptop next to a glass of water',
                    image: 'https://picsum.photos/id/6/1230/500',
                },
                {
                    title: 'Slide 8',
                    alt: 'Three people at a table with a tablet',
                    image: 'https://picsum.photos/id/7/1230/500',
                },
            ],
        }
    },
})
</script>
