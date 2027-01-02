<template>
    <div class="theme-preview">
        <div class="columns is-desktop">
            <!-- Controls column -->
            <div class="column is-narrow">
                <div class="box controls-box">
                    <h4 class="title is-6 mb-4">Theme Controls</h4>

                    <div class="field">
                        <label class="label is-small" for="theme-primary">
                            Primary Color
                            <span class="color-swatch" :style="{ background: primaryHex }" />
                        </label>
                        <div class="control">
                            <input
                                id="theme-primary"
                                class="color-input"
                                type="color"
                                v-model="primaryHex" />
                        </div>
                    </div>

                    <div class="field">
                        <label class="label is-small" for="theme-success">
                            Success Color
                            <span class="color-swatch" :style="{ background: successHex }" />
                        </label>
                        <div class="control">
                            <input
                                id="theme-success"
                                class="color-input"
                                type="color"
                                v-model="successHex" />
                        </div>
                    </div>

                    <div class="field">
                        <label class="label is-small" for="theme-danger">
                            Danger Color
                            <span class="color-swatch" :style="{ background: dangerHex }" />
                        </label>
                        <div class="control">
                            <input
                                id="theme-danger"
                                class="color-input"
                                type="color"
                                v-model="dangerHex" />
                        </div>
                    </div>

                    <div class="field">
                        <label class="label is-small" for="theme-warning">
                            Warning Color
                            <span class="color-swatch" :style="{ background: warningHex }" />
                        </label>
                        <div class="control">
                            <input
                                id="theme-warning"
                                class="color-input"
                                type="color"
                                v-model="warningHex" />
                        </div>
                    </div>

                    <div class="field">
                        <label class="label is-small" for="theme-radius"
                            >Border Radius: {{ radius }}px</label
                        >
                        <div class="control">
                            <input
                                id="theme-radius"
                                type="range"
                                v-model.number="radius"
                                min="0"
                                max="16"
                                step="1"
                                class="radius-slider" />
                        </div>
                    </div>

                    <b-button size="is-small" @click="resetDefaults">Reset defaults</b-button>
                </div>
            </div>

            <!-- Preview column -->
            <div class="column">
                <div class="box preview-box" :style="previewVars">
                    <h4 class="title is-6 mb-4">Live Preview</h4>

                    <div class="preview-row">
                        <b-button type="is-primary">Primary</b-button>
                        <b-button type="is-success">Success</b-button>
                        <b-button type="is-danger">Danger</b-button>
                        <b-button type="is-warning">Warning</b-button>
                        <b-button>Default</b-button>
                    </div>

                    <div class="preview-row">
                        <b-button type="is-primary" outlined>Outlined</b-button>
                        <b-button type="is-primary" rounded>Rounded</b-button>
                        <b-button type="is-primary" loading>Loading</b-button>
                    </div>

                    <div class="preview-row">
                        <b-input placeholder="Text input" />
                    </div>

                    <div class="preview-row">
                        <b-tag type="is-primary">Primary tag</b-tag>
                        <b-tag type="is-success">Success tag</b-tag>
                        <b-tag type="is-danger">Danger tag</b-tag>
                        <b-tag type="is-warning">Warning tag</b-tag>
                    </div>

                    <div class="preview-row">
                        <b-progress
                            aria-label="Upload"
                            type="is-primary"
                            :value="65"
                            :max="100"
                            show-value />
                    </div>

                    <div class="preview-row">
                        <b-progress
                            aria-label="Upload"
                            type="is-success"
                            :value="40"
                            :max="100"
                            show-value />
                    </div>
                </div>
            </div>
        </div>

        <!-- Generated CSS -->
        <div class="mt-4">
            <div class="is-flex is-align-items-center is-justify-content-space-between mb-2">
                <p><strong>Generated CSS</strong> — paste this into your stylesheet:</p>
                <b-button size="is-small" type="is-text" @click="copyCss">
                    {{ copied ? 'Copied!' : 'Copy' }}
                </b-button>
            </div>
            <pre class="generated-css"><code>{{ generatedCss }}</code></pre>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BButton, BInput, BTag, BProgress } from 'buefy'

function hexToHsl(hex: string): { h: number; s: number; l: number } {
    const r = parseInt(hex.slice(1, 3), 16) / 255
    const g = parseInt(hex.slice(3, 5), 16) / 255
    const b = parseInt(hex.slice(5, 7), 16) / 255

    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const l = (max + min) / 2
    let h = 0
    let s = 0

    if (max !== min) {
        const d = max - min
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
        switch (max) {
            case r:
                h = ((g - b) / d + (g < b ? 6 : 0)) / 6
                break
            case g:
                h = ((b - r) / d + 2) / 6
                break
            case b:
                h = ((r - g) / d + 4) / 6
                break
        }
    }

    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100),
    }
}

// Bulma's own values, so that the untouched generator changes nothing
const DEFAULTS = {
    primaryHex: '#00d1b2',
    successHex: '#48c78e',
    dangerHex: '#ff6685',
    warningHex: '#ffb70f',
    radius: 6,
}

// The lightness of the dark text that Bulma puts on each of these colors
const DARK_TEXT_LIGHTNESS = { primary: 6, success: 8, warning: 8, danger: 5 }

type ColorName = keyof typeof DARK_TEXT_LIGHTNESS

function luminance(h: number, s: number, l: number): number {
    const chroma = (s / 100) * Math.min(l / 100, 1 - l / 100)
    const [r, g, b] = [0, 8, 4].map((offset) => {
        const k = (offset + h / 30) % 12
        const channel = l / 100 - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Bulma chooses the text color of a color when Sass compiles it, so it stays
 * when only CSS variables change. This returns the lightness of white or of
 * Bulma's dark text, whichever has more contrast. For a few colors neither
 * reaches the 4.5:1 of WCAG AA. Black or white always does.
 */
function textLightness(name: ColorName, { h, s, l }: { h: number; s: number; l: number }) {
    const background = luminance(h, s, l)
    const dark = DARK_TEXT_LIGHTNESS[name]
    const whiteContrast = 1.05 / (background + 0.05)
    const darkContrast = (background + 0.05) / (luminance(h, s, dark) + 0.05)
    if (Math.max(whiteContrast, darkContrast) >= 4.5) {
        return whiteContrast > darkContrast ? 100 : dark
    }
    const blackContrast = (background + 0.05) / 0.05
    return whiteContrast > blackContrast ? 100 : 0
}

export default defineComponent({
    components: { BButton, BInput, BTag, BProgress },
    data() {
        return {
            primaryHex: DEFAULTS.primaryHex,
            successHex: DEFAULTS.successHex,
            dangerHex: DEFAULTS.dangerHex,
            warningHex: DEFAULTS.warningHex,
            radius: DEFAULTS.radius,
            copied: false,
        }
    },
    computed: {
        colors(): { name: ColorName; h: number; s: number; l: number; textL: number }[] {
            const hex: Record<ColorName, string> = {
                primary: this.primaryHex,
                success: this.successHex,
                danger: this.dangerHex,
                warning: this.warningHex,
            }
            return (Object.keys(hex) as ColorName[]).map((name) => {
                const color = hexToHsl(hex[name])
                return { name, ...color, textL: textLightness(name, color) }
            })
        },
        radii(): Record<string, string> {
            const r = this.radius
            // The same proportions as Bulma's four radii
            return {
                '--bulma-radius-small': `${Math.round((r * 2) / 3)}px`,
                '--bulma-radius': `${r}px`,
                '--bulma-radius-medium': `${Math.round((r / 12) * 1000) / 1000}em`,
                '--bulma-radius-large': `${r * 2}px`,
            }
        },
        previewVars(): Record<string, string> {
            const vars: Record<string, string> = {
                ...this.radii,
                // Buttons and inputs read these, which Bulma also builds on :root
                '--bulma-control-radius': 'var(--bulma-radius)',
                '--bulma-control-radius-small': 'var(--bulma-radius-small)',
            }
            for (const { name, h, s, l, textL } of this.colors) {
                vars[`--bulma-${name}-h`] = `${h}deg`
                vars[`--bulma-${name}-s`] = `${s}%`
                vars[`--bulma-${name}-l`] = `${l}%`
                vars[`--bulma-${name}-invert-l`] = `${textL}%`
                // Bulma builds these on :root, so on this box they would keep
                // the colors of the site, for example in the progress bars
                vars[`--bulma-${name}`] = `hsl(${h}deg, ${s}%, ${l}%)`
                vars[`--bulma-${name}-invert`] = `hsl(${h}deg, ${s}%, ${textL}%)`
            }
            return vars
        },
        generatedCss(): string {
            const colors = this.colors.map(
                ({ name, h, s, l, textL }) => `  --bulma-${name}-h: ${h}deg;
  --bulma-${name}-s: ${s}%;
  --bulma-${name}-l: ${l}%;
  --bulma-${name}-invert-l: ${textL}%; /* text on this color */`,
            )
            const radii = Object.entries(this.radii).map(([name, value]) => `  ${name}: ${value};`)

            return `/* Load this after Buefy's stylesheet */
:root {
${colors.join('\n\n')}

${radii.join('\n')}
}`
        },
    },
    methods: {
        resetDefaults() {
            this.primaryHex = DEFAULTS.primaryHex
            this.successHex = DEFAULTS.successHex
            this.dangerHex = DEFAULTS.dangerHex
            this.warningHex = DEFAULTS.warningHex
            this.radius = DEFAULTS.radius
        },
        async copyCss() {
            await navigator.clipboard.writeText(this.generatedCss)
            this.copied = true
            setTimeout(() => {
                this.copied = false
            }, 1500)
        },
    },
})
</script>

<style scoped>
.theme-preview {
    width: 100%;
}

.controls-box {
    min-width: 220px;
}

.preview-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
    align-items: center;
}

/* A progress bar in a flex row has no width of its own */
.preview-row > .progress-wrapper {
    flex: 1;
}

.preview-row:last-child {
    margin-bottom: 0;
}

.color-input {
    width: 48px;
    height: 32px;
    padding: 2px;
    border: 1px solid #dbdbdb;
    border-radius: 4px;
    cursor: pointer;
    background: none;
}

.color-swatch {
    display: inline-block;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1px solid rgba(0, 0, 0, 0.15);
    vertical-align: middle;
    margin-left: 4px;
}

.radius-slider {
    width: 100%;
    cursor: pointer;
}

.generated-css {
    margin: 0;
    padding: 1rem;
    border-radius: 4px;
    background: #2b2b2b;
    color: #f5f5f5;
    font-family: monospace;
    font-size: 0.85rem;
    overflow-x: auto;
    white-space: pre;
}
</style>
