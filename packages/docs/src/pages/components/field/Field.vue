<template>
    <div>
        <div class="content">
            <p>These components should be used as a <strong>direct child</strong> of Field:</p>
            <ul>
                <li>Autocomplete</li>
                <li>Checkbox Button</li>
                <li>Datepicker</li>
                <li>Input</li>
                <li>Radio Button</li>
                <li>Select</li>
                <li>Taginput</li>
                <li>Timepicker</li>
                <li>Upload</li>
                <li><code>.control</code> elements (html class)</li>
            </ul>
            <p>
                If the only form component in the field is an Input, Select, Numberinput,
                Autocomplete, Taginput, Upload, or a picker with an input, the label belongs to it.
                Clicking the label focuses it, which also opens a picker, and screen readers
                announce the label.
            </p>
            <p>
                Otherwise the label becomes the name of the whole group: with several form
                components, and with Checkbox, Radio, Switch, Slider, Rate, Colorpicker, or an
                inline picker. The attributes for this are added in the browser, not in
                server-rendered HTML.
            </p>
            <p>
                Plain HTML controls, and controls inside a Dropdown, Table, Modal or Sidebar, don't
                count. To choose the control yourself, set <code>label-for</code> to the
                <code>id</code> of its native element. A form component with that
                <code>id</code> puts it on its native element, even with
                <code>compat-fallthrough</code>.
            </p>
            <p>
                The message is linked too: screen readers read it after the label of every form
                component in the field, with <code>aria-describedby</code>. With
                <code>type="is-danger"</code> the form components also get
                <code>aria-invalid="true"</code>, except Radio and the button of a Colorpicker,
                because ARIA doesn't have it for those. For an inline picker, the message describes
                the group, which needs a label.
            </p>
            <p>
                Only the type of the closest field counts, and a message describes everything inside
                its field, also nested fields. The message of HTML5 validation is only for the
                components directly in the field. A message isn't announced at the moment it
                appears.
            </p>
            <p>
                To use your own value instead, set <code>aria-describedby</code> or
                <code>aria-invalid</code> on the form component. This doesn't work for Checkbox,
                Radio, Switch and Slider, also not for the buttons of Checkbox and Radio: they put
                these attributes on their outer element, and the field still adds its own to the
                control inside.
            </p>
            <SectionTitle id="id-on-input" class="title is-4"
                >The id of a form component</SectionTitle
            >
            <p>
                The <code>class</code>, <code>style</code> and <code>id</code> of a form component
                go to its root element, and all other attributes to its native element. Checkbox,
                Radio and Switch keep the others on the root element too. So
                <code>document.getElementById()</code> or a label outside of a Field finds the root
                element, not the input.
            </p>
            <p>
                Set the <code>id-on-input</code> prop, or the
                <code>defaultIdOnInput</code> constructor option for all form components, to put the
                <code>id</code> on the native element. <code>class</code> and <code>style</code>
                stay on the root element, so you can still style the whole component.
            </p>
            <CodeView :code="idOnInputCode" lang="html" expanded />
            <ul>
                <li>
                    The native element is an input, textarea or select, or the button of a
                    Colorpicker. Without one, such as in an inline picker, with a custom trigger, or
                    in a full Taginput, the <code>id</code> stays on the root element.
                </li>
                <li>
                    Slider and Rate don't have the prop, because they have no native input. Neither
                    do Table and other components that aren't form components.
                </li>
                <li>
                    With <code>:compat-fallthrough="false"</code>, <code>class</code>,
                    <code>style</code> and <code>id</code> all go to the native element, and
                    <code>id-on-input</code> changes nothing.
                </li>
                <li>
                    A Checkbox with both an <code>id</code> and an <code>input-id</code> keeps them
                    on the root element and the input.
                </li>
                <li>
                    If your own component extends Checkbox, Radio, Switch or one of the buttons, and
                    has its own template, change that template before you turn this on. Add
                    <code>v-bind="rootAttrs"</code> to its root element and
                    <code>:id="idForInput"</code> to its input. Without them, a component with an
                    <code>id</code> loses all its attributes and listeners. If it sets
                    <code>inheritAttrs</code>, <code>id-on-input</code> does nothing.
                </li>
            </ul>
            <p>
                Before you turn it on in an existing app, look for styles, tests and scripts that
                use the <code>id</code> to find the root element, such as <code>#email .icon</code>.
                Use a <code>class</code> for those.
            </p>
        </div>

        <hr />

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example
            :component="ExLabelPosition"
            :code="ExLabelPositionCode"
            title="Label Position"
            vertical>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.8</span>
            </div>
            <p>Add the <code>label-position</code> prop to modify field style.</p>
            <p>
                With <code>on-border</code>, the label covers the border behind it with the
                background color of the field, so it works on any page. If you give your fields a
                background of your own, set the same color as
                <code>--bulma-input-background-color</code>.
            </p>
            <b-message type="is-info">
                You can set the <code>defaultFieldLabelPosition</code> constructor option to
                override the default style
            </b-message>
        </Example>

        <Example
            :component="ExObjectSyntax"
            :code="ExObjectSyntaxCode"
            title="Object syntax"
            vertical>
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.0</span>
            </div>
            <p>
                You can also use object syntax for <code>type</code> and <code>message</code> props
                just like Vuejs <code>class</code>.
            </p>
        </Example>

        <Example :component="ExAddons" :code="ExAddonsCode" title="Addons" vertical>
            <p>
                The above cited components are automatically attached together when inside a Field.
            </p>
            <p>
                Use the <code>expanded</code> prop <u>on the control</u> to
                <b>fill up the remaining space</b>.
            </p>
            <b-message type="is-info">
                <b>Note:</b> Beware of its responsiveness, avoid large groups of addons since they
                don't break lines.
            </b-message>
        </Example>

        <Example :component="ExGroups" :code="ExGroupsCode" title="Groups">
            <p>You can group those components together with the <code>grouped</code> property.</p>
            <p>
                Use the <code>expanded</code> prop <u>on the control</u> to
                <b>fill up the remaining space</b>.
            </p>
        </Example>

        <Example :component="ExGroupExpanded" :code="ExGroupExpandedCode" title="Nested groups">
            <p>
                Nested Fields can be grouped as well, you have to use the <code>expanded</code> prop
                <u>on the Field</u> to <b>fill up the remaining space</b>.
            </p>
        </Example>

        <Example
            :component="ExGroupMultiline"
            :code="ExGroupMultilineCode"
            title="Responsive groups"
            vertical>
            <p>
                Add the <code>group-multiline</code> prop to allow controls to fill up
                <b>multiple lines</b>. This is ideal for a long list of controls.
            </p>
        </Example>

        <Example :component="ExPositions" :code="ExPositionsCode" title="Positions">
            <p>Add the <code>position</code> prop to modify its alignment.</p>
        </Example>

        <Example
            :component="ExCombineAddonsGroups"
            :code="ExCombineAddonsGroupsCode"
            title="Combining addons and groups" />

        <Example :component="ExHorizontal" :code="ExHorizontalCode" title="Horizontal">
            <p>
                Add the <code>horizontal</code> prop for aligning label and control in horizontal
                forms.
            </p>
            <b-message type="is-info">
                <b>Note:</b> Each child element of a <code>&lt;b-field horizontal/&gt;</code> will
                be automatically wrapped inside a <code>Field</code> component.
            </b-message>
        </Example>

        <Example :component="ExCustomClass" :code="ExCustomClassCode" title="Label classes">
            <p>Add the <code>custom-class</code> prop to adjust the styling of the label.</p>
        </Example>

        <Example :component="ExLabelSlot" :code="ExLabelSlotCode" title="Label slot">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.6</span>
            </div>
            <p>
                Use the <code>label</code> slot for complex labels with HTML content or components.
                Note it overrides the <code>label</code> prop.
            </p>
        </Example>

        <ApiView :data="api" />
        <VariablesView
            :data="variables"
            link="https://bulma.io/documentation/form/general/#sass-and-css-variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage } from 'buefy'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import SectionTitle from '@/components/SectionTitle.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/field'
import variables from './variables/field'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExObjectSyntax from './examples/ExObjectSyntax.vue'
import ExObjectSyntaxCode from './examples/ExObjectSyntax.vue?raw'

import ExAddons from './examples/ExAddons.vue'
import ExAddonsCode from './examples/ExAddons.vue?raw'

import ExGroups from './examples/ExGroups.vue'
import ExGroupsCode from './examples/ExGroups.vue?raw'

import ExGroupExpanded from './examples/ExGroupExpanded.vue'
import ExGroupExpandedCode from './examples/ExGroupExpanded.vue?raw'

import ExGroupMultiline from './examples/ExGroupMultiline.vue'
import ExGroupMultilineCode from './examples/ExGroupMultiline.vue?raw'

import ExPositions from './examples/ExPositions.vue'
import ExPositionsCode from './examples/ExPositions.vue?raw'

import ExCombineAddonsGroups from './examples/ExCombineAddonsGroups.vue'
import ExCombineAddonsGroupsCode from './examples/ExCombineAddonsGroups.vue?raw'

import ExHorizontal from './examples/ExHorizontal.vue'
import ExHorizontalCode from './examples/ExHorizontal.vue?raw'

import ExCustomClass from './examples/ExCustomClass.vue'
import ExCustomClassCode from './examples/ExCustomClass.vue?raw'

import ExLabelSlot from './examples/ExLabelSlot.vue'
import ExLabelSlotCode from './examples/ExLabelSlot.vue?raw'

import ExLabelPosition from './examples/ExLabelPosition.vue'
import ExLabelPositionCode from './examples/ExLabelPosition.vue?raw'

const idOnInputCode = `<label for="email">Email</label>
<b-input id="email" class="wide" id-on-input />

<!-- renders -->
<div class="control wide">
    <input id="email" class="input" type="text">
</div>`

export default defineComponent({
    components: {
        ApiView,
        BMessage,
        CodeView,
        Example,
        SectionTitle,
        VariablesView,
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExObjectSyntax,
                ExAddons,
                ExGroups,
                ExGroupExpanded,
                ExGroupMultiline,
                ExPositions,
                ExCombineAddonsGroups,
                ExHorizontal,
                ExCustomClass,
                ExLabelSlot,
                ExLabelPosition,
            }),
            idOnInputCode,
            ExSimpleCode,
            ExObjectSyntaxCode,
            ExAddonsCode,
            ExGroupsCode,
            ExGroupExpandedCode,
            ExGroupMultilineCode,
            ExPositionsCode,
            ExCombineAddonsGroupsCode,
            ExHorizontalCode,
            ExCustomClassCode,
            ExLabelSlotCode,
            ExLabelPositionCode,
        }
    },
})
</script>
