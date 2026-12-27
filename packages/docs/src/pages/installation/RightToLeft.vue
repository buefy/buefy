<template>
    <div>
        <div class="content">
            <p>
                Arabic, Hebrew, Persian and other languages are written from right to left. Set
                <code>dir="rtl"</code>, and most components follow it. You don't need other styles.
            </p>
        </div>

        <section>
            <SectionTitle id="set-the-direction" class="title is-4">Set the direction</SectionTitle>
            <CodeView :code="preformat(setDirection)" lang="html" expanded />
            <div class="content mt-4">
                <p>
                    Or set it on one element, for a part of the page. It can change while the app
                    runs. Use the <code>dir</code> attribute, because <code>direction</code> in CSS
                    alone doesn't turn everything around.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="what-changes" class="title is-4">What changes</SectionTitle>
            <div class="content">
                <ul>
                    <li>Spaces, borders and round corners are on the other side.</li>
                    <li>Sticky columns of a Table stay at the right edge.</li>
                    <li>
                        A Slider starts on the right. The left arrow key makes the value higher, and
                        the right one makes it lower. The up and down keys don't change.
                    </li>
                    <li>
                        The next item of a Carousel or Carousel List comes from the left. The arrows
                        and dragging match that.
                    </li>
                    <li>
                        In Tabs and in the calendar of a Datepicker, the left arrow key goes to the
                        next one, because that is on the left.
                    </li>
                    <li>
                        In a Tree, the left arrow key opens a node, and the right one closes it.
                    </li>
                    <li>A time is still written from left to right: hours first, then minutes.</li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="icons" class="title is-4">Icons that point to one side</SectionTitle>
            <div class="content">
                <p>
                    Buefy turns around the previous and next icons of Pagination, Datepicker, Steps
                    and Carousel, the icon that opens a row of a Table or a node of a Tree, and the
                    arrow between the items of a Breadcrumb.
                </p>
                <p>
                    It goes by the CSS class of the icon, such as <code>mdi-chevron-left</code>. A
                    previous icon with <code>left</code> in its class turns around, and so does a
                    next icon with <code>right</code>. Other icons stay as they are. So if you
                    already swapped them, as here, nothing changes:
                </p>
            </div>
            <CodeView :code="preformat(swapIcons)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>
                    Some icon components, for example with <code>defaultIconComponent</code>, draw
                    an icon without its name in a class. Buefy can't tell where those point. Swap
                    them as above, or turn them around with your own CSS.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="your-own-styles" class="title is-4">Your own styles</SectionTitle>
            <div class="content">
                <ul>
                    <li>
                        Did you add CSS or code to fix Buefy on right-to-left pages? Check whether
                        you still need it. A part that Buefy now turns around can otherwise turn
                        twice.
                    </li>
                    <li>
                        Did you move the arrows of a Carousel with <code>left</code> and
                        <code>right</code>? On right-to-left pages, Buefy sets the other side, so
                        both apply. Use the variable
                        <code>--bulma-carousel-arrow-icon-spaced</code>, or
                        <code>inset-inline-start</code> and <code>inset-inline-end</code>.
                    </li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="not-supported" class="title is-4">Not supported yet</SectionTitle>
            <div class="content">
                <ul>
                    <li>
                        Select: its arrow moves to the left, but its icons and the space for the
                        arrow don't, so they can cover the text or each other.
                    </li>
                    <li>Menus, tooltips, sidebars and notices open on the same side as before.</li>
                    <li>
                        Browsers without
                        <a
                            href="https://developer.mozilla.org/en-US/docs/Web/CSS/:dir"
                            target="_blank"
                            rel="noopener"
                            ><code>:dir()</code></a
                        >, such as Chrome before version 120, don't turn around sliders, carousels,
                        sticky columns, icons and the arrow of a Breadcrumb. The left and right
                        arrow keys of Tabs, Datepicker and Tree also stay as on a left-to-right
                        page.
                    </li>
                </ul>
            </div>
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import CodeView from '@/components/CodeView.vue'
import { preformat } from '@/utils'

import { setDirection, swapIcons } from './usage/rightToLeft'
import SectionTitle from '@/components/SectionTitle.vue'

export default defineComponent({
    components: { SectionTitle, CodeView },
    data() {
        return { setDirection, swapIcons }
    },
    methods: { preformat },
})
</script>
