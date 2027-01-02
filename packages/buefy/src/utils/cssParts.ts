/**
 * The size of a part. Names have no `is-`, and `string` is for a size of the app itself.
 *
 * @public
 */
export type CssSize = 'small' | 'normal' | 'medium' | 'large' | (string & {})

/**
 * The color of a part. Names have no `is-`, so `type="is-primary"` is `primary`. Of several names,
 * only the first one becomes `type`. The others are in `classes`.
 *
 * @public
 */
export interface CssColor {
    type: string | undefined
    /**
     * The second name of a type such as `is-primary is-light`. It is a lighter or darker variant of
     * the color, and says nothing about dark mode, which an adapter is never told: do that in CSS.
     */
    tone: 'light' | 'dark' | undefined
}

type CssMenuPosition = 'top-right' | 'top-left' | 'bottom-left' | 'bottom-right'
type CssNoticePosition = CssMenuPosition | 'top' | 'bottom'

/**
 * The parts that the `cssAdapter` option is asked for, and what it gets to know about each.
 *
 * @remarks
 * Experimental, like the option: any release can add, change and remove parts and states.
 *
 * A part is an element that has a class without an adapter, or a native control.
 *
 * The name before the dot is the component. Alone, it is the root element, except for the ones with
 * a `.control` around them: `input` and `select` are the native control, and `checkbox-button` and
 * `radio-button` are the button.
 *
 * Each part gets what its component knows, and some get more that is only about them.
 * `cssStates.ts` says where the values come from.
 *
 * There is no `disabled` if the component has a native control: in CSS, that is `:disabled`, or
 * `:has(:disabled)` for the elements around it. Buefy doesn't know about a disabled `<fieldset>`.
 *
 * @public
 */
export interface CssPartStates {
    /** Around what the badge belongs to. The badge has its place at a corner of it. */
    badge: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        /** It is only a dot, without a text. */
        dot: boolean
        /** The corner. */
        position: CssMenuPosition
    }
    /** The number, text or dot. */
    'badge.mark': CssPartStates['badge']

    breadcrumb: {
        position: 'left' | 'centered' | 'right' | (string & {}) | undefined
        /** What is between two items. A slash if it is missing. */
        separator: 'arrow' | 'bullet' | 'dot' | 'succeeds' | (string & {}) | undefined
        size: CssSize | undefined
    }
    /** The `<ul>`. It has no class without an adapter. */
    'breadcrumb.list': CssPartStates['breadcrumb']
    /** It doesn't know the states of the breadcrumb. */
    'breadcrumb.item': {
        /** It is the current page. */
        active: boolean
    }
    /** The link in an item, or what its `tag` says. It has no class without an adapter. */
    'breadcrumb.link': CssPartStates['breadcrumb.item']

    button: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        loading: boolean
        outlined: boolean
        expanded: boolean
        inverted: boolean
        focused: boolean
        active: boolean
        hovered: boolean
        selected: boolean
    }

    /** The box around an icon, except for the ones that are `input.icon` or `select.icon`. */
    icon: CssColor & {
        size: CssSize | undefined
        /** The icon is drawn with lines, so it must not be filled. */
        stroke: boolean
        /** It stands for something that is loading, and should turn. */
        spinning: boolean
    }

    /** The `<figure>`. */
    image: {
        /** It is as wide as there is room. */
        responsive: boolean
        rounded: boolean
        /** Such as `16by9`. */
        ratio: string | undefined
        /**
         * The `<figure>` has its height by `padding-top` in `style`, because Bulma has no class for
         * the ratio. Don't set the ratio again then. The images have to cover it.
         */
        ratioInStyle: boolean
    }
    'image.img': CssPartStates['image']
    /** The image of the `placeholder` prop. It lies over the other one until that is loaded. */
    'image.placeholder': CssPartStates['image']

    field: {
        horizontal: boolean
        expanded: boolean
        /** Where the label is, if it isn't above the field. */
        labelPosition: 'inside' | 'on-border' | undefined
        /** There is a number input right inside. */
        hasNumberinput: boolean
        /** Of that number input. Its first button moves a label that is on the border. */
        numberinputSize: CssSize | undefined
        /** The buttons of that number input are attached to it. */
        numberinputCompact: boolean
    }
    /** The column of a horizontal field that has the label. */
    'field.label-column': CssPartStates['field'] & {
        /** `normal` if the label is next to a control, and has to line up with its text. */
        size: CssSize | undefined
    }
    'field.label': CssPartStates['field']
    /**
     * Around the controls of a field that is horizontal or has several of them. In a horizontal one,
     * it is a component of its own, and doesn't know the states of the field.
     */
    'field.body': { horizontal: boolean }
    /** The field that Buefy adds around several controls. It is this part in place of `field`. */
    'field.group': CssPartStates['field'] & {
        /** Next to each other with a gap. */
        grouped: boolean
        /** Attached to each other. */
        addons: boolean
        /** They go on in the next line if there is no room. */
        wrap: boolean
        position: 'centered' | 'right' | (string & {}) | undefined
    }
    'field.message': CssPartStates['field'] & CssColor

    /** `type` is the color of the field around it. The same for `select`. */
    input: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        /** It is a `<textarea>`. */
        multiline: boolean
        expanded: boolean
        loading: boolean
        hasIconLeft: boolean
        /** Also for the icon of the status, and while it is loading, which shows in that place. */
        hasIconRight: boolean
        /** The field around it shows a message, which comes right below. */
        hasMessage: boolean
    }
    /** Around the input and its icons. */
    'input.control': CssPartStates['input']
    'input.icon': CssPartStates['icon'] & {
        side: 'left' | 'right'
        clickable: boolean
        /** The size of the input. `size` is the one of the icon, which is smaller. */
        controlSize: CssSize | undefined
    }
    /** How many characters there are, and how many there can be. */
    'input.counter': CssPartStates['input'] & { visible: boolean }

    /** The native `<select>`. It has no class without an adapter. */
    select: CssColor & {
        size: CssSize | undefined
        expanded: boolean
        loading: boolean
        multiple: boolean
        rounded: boolean
        empty: boolean
        hasIconLeft: boolean
    }
    'select.control': CssPartStates['select']
    /** Right around the native `<select>`. It can show the arrow, which a `<select>` can't. */
    'select.box': CssPartStates['select']
    'select.icon': CssPartStates['icon'] & {
        side: 'left'
        /** The size of the select. `size` is the one of the icon, which is smaller. */
        controlSize: CssSize | undefined
    }

    /** The label around the native input. The same for radio and switch. */
    checkbox: CssColor & { size: CssSize | undefined; checked: boolean; indeterminate: boolean }
    /**
     * The native input. It has no class without an adapter. In CSS, `:checked` and `:indeterminate`
     * tell its state. The same for all parts that end in `.input`.
     */
    'checkbox.input': CssPartStates['checkbox']
    /** What people see instead of the native input. */
    'checkbox.check': CssPartStates['checkbox']
    'checkbox.label': CssPartStates['checkbox']

    /**
     * `checked` follows `v-model`. Without it, `checked` stays `true` after people choose another
     * radio of the group. In CSS, `:checked` of the native input is always right.
     */
    radio: CssColor & { size: CssSize | undefined; checked: boolean }
    'radio.input': CssPartStates['radio']
    'radio.check': CssPartStates['radio']
    'radio.label': CssPartStates['radio']

    switch: CssColor & {
        /** The color while it is off. */
        passiveType: string | undefined
        /** What `tone` is to `type`. */
        passiveTone: CssColor['tone']
        size: CssSize | undefined
        rounded: boolean
        outlined: boolean
        /** The label is on the left. */
        leftLabel: boolean
        checked: boolean
        pressed: boolean
    }
    'switch.input': CssPartStates['switch']
    'switch.check': CssPartStates['switch']
    'switch.label': CssPartStates['switch']

    /** `type` is also there while it isn't checked. Without an adapter, it has no color then. */
    'checkbox-button': CssColor & {
        size: CssSize | undefined
        expanded: boolean
        focused: boolean
        checked: boolean
    }
    'checkbox-button.control': CssPartStates['checkbox-button']
    'checkbox-button.input': CssPartStates['checkbox-button']
    /** See `checkbox-button` for `type`, and `radio` for `checked`. */
    'radio-button': CssPartStates['checkbox-button']
    'radio-button.control': CssPartStates['radio-button']
    'radio-button.input': CssPartStates['radio-button']

    numberinput: CssColor & {
        size: CssSize | undefined
        /** Its buttons are round. */
        rounded: boolean
        expanded: boolean
        /** The buttons are attached to the input. */
        compact: boolean
    }
    /** Around a button. */
    'numberinput.control': CssPartStates['numberinput'] & { operation: 'plus' | 'minus' }
    'numberinput.button': CssPartStates['numberinput.control'] & {
        /**
         * At the limit, or because of the prop. The button can have only `aria-disabled` then, to
         * keep the focus. In a disabled `<fieldset>`, only `:disabled` says so.
         */
        disabled: boolean
    }

    otpinput: CssColor & {
        size: CssSize | undefined
        /** Its boxes are round. */
        rounded: boolean
        expanded: boolean
        loading: boolean
    }
    /** The native input. It lies over the boxes and has to be transparent, also its text. */
    'otpinput.input': CssPartStates['otpinput']
    /** Around the boxes. It has no pointer events, so that a click reaches the input. */
    'otpinput.cells': CssPartStates['otpinput']
    /** A box for one character. It shows the focus, the caret and the selection of the input. */
    'otpinput.cell': CssPartStates['otpinput'] & {
        /** It has a character. */
        filled: boolean
        /** The caret is here. */
        focused: boolean
        /** The character is selected. */
        selected: boolean
        /** The caret is behind the last character, and not before the one in the box. */
        caretAfter: boolean
    }

    rate: {
        size: CssSize | undefined
        disabled: boolean
        /** There is a gap between the stars. */
        spaced: boolean
        /** The text is before the stars. */
        rtl: boolean
    }
    /** Around one star. The half of a star needs it to be positioned. */
    'rate.item': CssPartStates['rate'] & {
        /** The value reaches it, or the pointer. */
        filled: boolean
        /** Only a part of it is colored, which is `rate.half`. */
        half: boolean
    }
    /** The star. `size` is the one of `rate`. */
    'rate.icon': CssPartStates['icon'] & { filled: boolean; half: boolean }
    /**
     * Lies over a star and shows a part of another one. It has to cut off what is outside of it. Its
     * width is in `style`.
     */
    'rate.half': CssPartStates['rate']
    /** The star in it. It has the width of a whole one in `style`, and must not shrink. */
    'rate.half-icon': CssPartStates['icon']
    'rate.text': CssPartStates['rate']

    slider: CssColor & {
        size: CssSize | undefined
        /** The thumbs are round. */
        rounded: boolean
        disabled: boolean
        /** One of the thumbs is moving. */
        dragging: boolean
        /** There is more room around it to click. */
        biggerFocus: boolean
    }
    'slider.track': CssPartStates['slider']
    /** The colored part of the track. Its place and width are in `style`. */
    'slider.fill': CssPartStates['slider']
    /** Around a thumb. Its place is in `style`. */
    'slider.thumb-box': CssPartStates['slider'] & {
        /** It is the one that is moving. */
        dragged: boolean
        /** It shows the value. */
        hasIndicator: boolean
    }
    'slider.thumb': CssPartStates['slider.thumb-box']
    /** Its place is in `style`. */
    'slider.tick': CssPartStates['slider'] & {
        /** It isn't at an end of the slider, where only its label is needed. */
        visible: boolean
    }
    'slider.tick-label': CssPartStates['slider.tick']

    'dropdown.trigger': {
        /** The menu is there: it is open, or `inline`, which is always open. */
        open: boolean
        disabled: boolean
        expanded: boolean
        hoverable: boolean
        /** A tap or a key opened a menu that is `hoverable`. The pointer does nothing then. */
        touchEnabled: boolean
        inline: boolean
        /**
         * On a phone, it opens as a modal. This is the setting and also `true` on a wide screen, so
         * put the look into a media query.
         */
        mobileModal: boolean
        scrollable: boolean
        /** Where it opens. Below the trigger and to the right if it is missing. */
        position: CssMenuPosition | undefined
    }
    /** With `append-to-body`, also the element around the menu in the body. */
    dropdown: CssPartStates['dropdown.trigger'] & {
        /** It is the element around the menu in the body, and not the root. */
        inBody: boolean
    }
    /** Covers the page behind a menu, on phones. */
    'dropdown.background': CssPartStates['dropdown.trigger']
    /** Buefy shows and hides it. It has its place in `style` with `append-to-body`. */
    'dropdown.menu': CssPartStates['dropdown.trigger'] & {
        /** Don't set `top`, `right`, `bottom` or `left` then, which Buefy does in `style`. */
        inBody: boolean
    }
    'dropdown.content': CssPartStates['dropdown.trigger']
    'dropdown.item': {
        /** It is the value of the dropdown, or one of them. */
        selected: boolean
        disabled: boolean
        paddingless: boolean
        /** Not something to choose, but for example a search field. */
        custom: boolean
        /** A link inside gets the focus, and not the item. */
        hasLink: boolean
    }
    /** It has no states. */
    'dropdown.divider': Record<never, never>

    /** With `append-to-body`, also the element around the list in the body. */
    autocomplete: CssPartStates['autocomplete.content'] & {
        /** It is the element around the list in the body, and not the root. */
        inBody: boolean
    }
    /** Buefy shows and hides it. It has its place in `style` with `append-to-body`. */
    'autocomplete.menu': CssPartStates['autocomplete.content'] & {
        /** Don't set `top`, `right`, `bottom` or `left` then, which Buefy does in `style`. */
        inBody: boolean
    }
    /** The element that scrolls. It has to, and the items have to be positioned in it. */
    'autocomplete.content': {
        /** The list is there. It isn't if there is nothing to show in it. */
        open: boolean
        expanded: boolean
        /** Where the list opens. */
        position: 'top' | 'bottom'
    }
    'autocomplete.header': CssPartStates['autocomplete.content'] & {
        /** With the arrow keys or the pointer. The focus stays in the input. */
        highlighted: boolean
        selectable: boolean
    }
    'autocomplete.group': CssPartStates['autocomplete.content']
    'autocomplete.group-label': CssPartStates['autocomplete.content']
    'autocomplete.option': CssPartStates['autocomplete.content'] & { highlighted: boolean }
    'autocomplete.empty': CssPartStates['autocomplete.content']
    'autocomplete.footer': CssPartStates['autocomplete.header']

    /** It is only on the page while it is open. */
    loading: {
        /** It covers the page, and not only the element around it. */
        fullPage: boolean
    }
    'loading.background': CssPartStates['loading']
    /** It has to turn. Not there if the app has its own in the slot. */
    'loading.icon': CssPartStates['loading']

    message: CssColor & {
        size: CssSize | undefined
        /** It has a button to close it, if it has a header. */
        closable: boolean
    }
    'message.header': CssPartStates['message']
    /** An empty `<button>`, so the cross comes from CSS. */
    'message.close': CssPartStates['message']
    'message.body': CssPartStates['message']
    /** The icon and the content next to each other. */
    'message.row': CssPartStates['message']
    'message.icon-column': CssPartStates['message']
    /** `type` is the color of the message. */
    'message.icon': CssPartStates['icon']
    'message.content': CssPartStates['message']
    /** The root of the progress bar that shows when it closes. */
    'message.progress': CssPartStates['progress']
    /** Its parts also keep their classes of Buefy, because these start with `b-`. */
    clockpicker: CssColor & {
        size: CssSize | undefined
        expanded: boolean
        /** It is always visible, and shows the time in a header above the clock. */
        inline: boolean
    }
    /** Around everything in the menu. */
    'clockpicker.panel': CssPartStates['clockpicker']
    /** Above an `inline` clock. */
    'clockpicker.header': CssPartStates['clockpicker']
    /** The time in the header. */
    'clockpicker.title': CssPartStates['clockpicker']
    /**
     * Around the buttons for the hour and the minute. They are in the title, or else in a corner of
     * the clock. A time is written from left to right in right-to-left pages too.
     */
    'clockpicker.time': CssPartStates['clockpicker']
    /** Around the buttons for AM and PM. */
    'clockpicker.period': CssPartStates['clockpicker']
    'clockpicker.button': CssPartStates['clockpicker'] & {
        unit: 'hour' | 'minute' | 'period'
        /** The clock shows this unit, or it is the half of the day. */
        selected: boolean
    }
    'clockpicker.content': CssPartStates['clockpicker']
    /** Around the clock and the buttons in its corners. Buefy sets its size in `style`. */
    'clockpicker.body': CssPartStates['clockpicker']
    'clockpicker.footer': CssPartStates['clockpicker']
    /** The round face. The next ones are in it. */
    'clockpicker.face': CssPartStates['clockpicker']
    /**
     * For the keyboard and screen readers. It lies over the face, and must let the pointer through.
     */
    'clockpicker.slider': CssPartStates['clockpicker']
    /** Around the hand and the numbers. The middle of the clock has to be in its middle. */
    'clockpicker.dial': CssPartStates['clockpicker']
    /** Points to 12. Buefy turns it, so it needs its `transform-origin` in the middle of the dial. */
    'clockpicker.hand': CssPartStates['clockpicker']
    /** In the middle of the dial. Buefy moves it to its place with `transform`. */
    'clockpicker.number': CssPartStates['clockpicker'] & { selected: boolean; disabled: boolean }

    colorpicker: {
        size: CssSize | undefined
        expanded: boolean
        /** It is always visible, without a button. */
        inline: boolean
        /** The footer is next to the colors, and not below them. */
        horizontal: boolean
        representation: 'triangle' | 'square'
    }
    /** The name of the color in the button. */
    'colorpicker.value': CssPartStates['colorpicker']
    /** Around everything in the menu. It is this part in place of `dropdown.item`. */
    'colorpicker.panel': CssPartStates['dropdown.item'] & { horizontal: boolean }
    'colorpicker.header': CssPartStates['colorpicker']
    /** Around the triangle or the square. */
    'colorpicker.content': CssPartStates['colorpicker']
    'colorpicker.footer': CssPartStates['colorpicker']
    /** The fields for red, green and blue. It is this part in place of `field`. */
    'colorpicker.fields': CssPartStates['field']
    /** An `<svg>`. What Buefy turns in it has its `transform-origin` in the middle already. */
    'colorpicker.triangle': CssPartStates['colorpicker']
    /** Buefy sets its width. The hues fill it, and the shades lie on them with a `margin`. */
    'colorpicker.square': CssPartStates['colorpicker']
    /** The `<g>` with the hues and their thumb. Only in the triangle. */
    'colorpicker.hue-group': CssPartStates['colorpicker']
    /** Shows all hues, as a ring or as a square. */
    'colorpicker.hue': CssPartStates['colorpicker']
    /** Buefy sets the place of the thumbs. In the square, it is the one of their middle. */
    'colorpicker.hue-thumb': CssPartStates['colorpicker']
    /** The saturation and lightness of the hue. It is a `<g>` in the triangle. */
    'colorpicker.shade': CssPartStates['colorpicker']
    'colorpicker.shade-thumb': CssPartStates['colorpicker']
    /** Goes from the whole color to a transparent one. */
    'colorpicker.alpha': CssPartStates['colorpicker']
    /** Buefy sets the place of its middle. */
    'colorpicker.alpha-thumb': CssPartStates['colorpicker']

    datepicker: {
        size: CssSize | undefined
        expanded: boolean
        /** It is always visible, without an input. */
        inline: boolean
        /** On a wide screen, the footer is next to the calendar, and not below it. */
        horizontal: boolean
        /** There are events, so that all days need room for them. */
        hasEvents: boolean
        /** How events look. */
        indicators: 'dots' | 'bars' | (string & {}) | undefined
    }
    /** Around everything in the menu. It is this part in place of `dropdown.item`. */
    'datepicker.panel': CssPartStates['dropdown.item'] & { horizontal: boolean }
    'datepicker.header': CssPartStates['datepicker']
    /** Around the arrows, and the month and year between them. The arrows come first. */
    'datepicker.navigation': CssPartStates['datepicker']
    /** A link around an icon. */
    'datepicker.navigation-button': CssPartStates['datepicker'] & { direction: 'previous' | 'next' }
    /** It is this part in place of `icon`. */
    'datepicker.navigation-icon': CssPartStates['icon'] & {
        /** Buefy's own styles turn a `left` or `right` arrow around in right-to-left pages. */
        direction: 'previous' | 'next'
        /** The size of the datepicker. `size` is the one of the icon, which has none. */
        controlSize: CssSize | undefined
    }
    /** Around the month and the year. */
    'datepicker.selects': CssPartStates['datepicker']
    /** Around the table of the days. */
    'datepicker.content': CssPartStates['datepicker']
    'datepicker.footer': CssPartStates['datepicker']
    /** The days of a month, or the months of a year. Its elements are no `<table>`. */
    'datepicker.table': CssPartStates['datepicker']
    'datepicker.weekdays': CssPartStates['datepicker']
    /** Also the empty one above the numbers of the weeks. */
    'datepicker.weekday': CssPartStates['datepicker']
    /** Around the weeks, or around `datepicker.months`. */
    'datepicker.body': CssPartStates['datepicker']
    'datepicker.week': CssPartStates['datepicker']
    'datepicker.week-number': CssPartStates['datepicker'] & { clickable: boolean }
    'datepicker.day': CssPartStates['datepicker.month'] & {
        /** It belongs to the month before or after. */
        otherMonth: boolean
        /** It keeps its place if it isn't. Only days of other months can be invisible. */
        visible: boolean
        /** The setting that lets people choose days of other months. */
        nearbySelectable: boolean
    }
    'datepicker.months': CssPartStates['datepicker']
    'datepicker.month': CssPartStates['datepicker'] & {
        /** It is chosen, or in the chosen range. */
        selected: boolean
        /** The first of the chosen range. It can also be the last one. */
        rangeStart: boolean
        /** In the chosen range, but not one of its ends. */
        rangeMiddle: boolean
        rangeEnd: boolean
        /** In the range that a click would choose, with its ends. */
        hoveredRange: boolean
        /** The first of that range. Also `true` for a start alone, before there is a range. */
        hoveredRangeStart: boolean
        hoveredRangeMiddle: boolean
        hoveredRangeEnd: boolean
        /** Always `false` on a server, which can't know the day of the visitor. */
        today: boolean
        /** It can't be chosen. */
        disabled: boolean
        /** It shows an event. */
        hasEvent: boolean
    }
    /** Around the events of a day or month, which has to be positioned for it. */
    'datepicker.events': CssPartStates['datepicker']
    'datepicker.event': CssPartStates['datepicker'] &
        CssColor & {
            /** Its day or month is. */
            selected: boolean
        }

    /**
     * Around the time, and the slots next to it. The root of a datetimepicker is a `datepicker`, and
     * this is in the footer of that.
     */
    'datetimepicker.row': {
        size: CssSize | undefined
        expanded: boolean
        inline: boolean
        /** On a wide screen, the time is next to the calendar, and not below it. */
        horizontal: boolean
    }
    'datetimepicker.item': CssPartStates['datetimepicker.row'] & {
        /** The slot that it is for. Missing for the time. */
        side: 'left' | 'right' | undefined
    }

    /** `type` is the color of the field around it. The tags have a color of their own. */
    taginput: CssColor & {
        size: CssSize | undefined
        expanded: boolean
        focused: boolean
        /** People can type. Otherwise, there are as many tags as there can be. */
        hasInput: boolean
    }
    /**
     * Around the tags and the input. It looks like an input, and has the attribute `disabled` if it
     * is. The list of an autocomplete is as wide as the next element that is positioned.
     */
    'taginput.container': CssPartStates['taginput']
    /**
     * The autocomplete in it, in place of `autocomplete`. The `input` inside is asked as always, so
     * take its border away from here.
     */
    'taginput.autocomplete': CssPartStates['autocomplete.content'] & {
        /** The size of the taginput. */
        controlSize: CssSize | undefined
    }
    /** How many tags or characters there are, and how many there can be. */
    'taginput.counter': CssPartStates['taginput']

    /** It has the parts of a card, and none of `modal`. An adapter can answer both the same. */
    dialog: CssColor & {
        size: CssSize | undefined
        /** It covers an element of the app, and not the page. */
        inContainer: boolean
        hasTitle: boolean
        /** It has room for an icon next to the text. */
        hasIcon: boolean
        /** The text in the field isn't valid. */
        invalid: boolean
    }
    'dialog.background': CssPartStates['dialog']
    /** The box with everything that people see. */
    'dialog.card': CssPartStates['dialog']
    'dialog.header': CssPartStates['dialog']
    'dialog.title': CssPartStates['dialog']
    'dialog.body': CssPartStates['dialog']
    /** Around the icon and the text, which are next to each other. */
    'dialog.layout': CssPartStates['dialog']
    'dialog.icon-box': CssPartStates['dialog']
    'dialog.icon': CssPartStates['icon']
    /** Around the text and the field. */
    'dialog.content': CssPartStates['dialog']
    /** Around the field and its message. */
    'dialog.field': CssPartStates['dialog']
    'dialog.control': CssPartStates['dialog']
    'dialog.input': CssPartStates['dialog']
    /** What is wrong with the text in the field. It is also there without a text. */
    'dialog.error': CssPartStates['dialog']
    'dialog.footer': CssPartStates['dialog']
    'dialog.buttons': CssPartStates['dialog']
    'dialog.button': CssPartStates['button'] & {
        action: 'confirm' | 'cancel'
        /** The size of the dialog. `size` is the one of the button, which a dialog doesn't set. */
        dialogSize: CssSize | undefined
    }

    modal: {
        fullScreen: boolean
        /** It covers an element of the app, and not the page. */
        inContainer: boolean
        /** The app puts a card inside, which brings its own look. */
        hasCard: boolean
    }
    'modal.background': CssPartStates['modal']
    'modal.content': CssPartStates['modal']
    'modal.close': CssPartStates['modal']

    /**
     * The two elements that hold the toasts, snackbars and notifications which code opens. All apps
     * on the page share them, so each adds its classes, and `notices`, `is-top` and `is-bottom`
     * always stay. They cover the page, so they must let the pointer through.
     */
    notices: {
        position: 'top' | 'bottom'
        /** They are in an element of the app, and not in the body. */
        inContainer: boolean
    }

    notification: CssColor & {
        /** Only if code opened it: where it is on the page. */
        position: CssNoticePosition | (string & {}) | undefined
        closable: boolean
    }
    /** An empty `<button>`, so the cross comes from CSS. */
    'notification.close': CssPartStates['notification']
    /** The icon and the content next to each other. */
    'notification.row': CssPartStates['notification']
    'notification.icon-column': CssPartStates['notification']
    /** `type` is the color of the notification. */
    'notification.icon': CssPartStates['icon']
    'notification.content': CssPartStates['notification']
    /** The text of the `message` prop. */
    'notification.text': CssPartStates['notification']
    /** The root of the progress bar that shows when it closes. */
    'notification.progress': CssPartStates['progress']

    progress: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        /** The bar reaches below the value in the middle, which may need another color. */
        moreThanHalf: boolean
        /** It has several bars, which are `progress.bar`, in place of the native `<progress>`. */
        hasBars: boolean
    }
    /** The native `<progress>`. In CSS, `:indeterminate` tells that it has no value. */
    'progress.native': CssPartStates['progress']
    /** The value, which lies over the native `<progress>`. */
    'progress.value': CssPartStates['progress']
    /** One of several bars. Buefy sets its width. */
    'progress.bar': CssColor & {
        /** Of the progress around it, like `rounded`. */
        size: CssSize | undefined
        rounded: boolean
    }
    'progress.bar-value': CssPartStates['progress.bar']

    skeleton: {
        size: CssSize | undefined
        /** At the start if it is missing. */
        position: 'centered' | 'right' | (string & {}) | undefined
        animated: boolean
        rounded: boolean
    }
    /** One line. Buefy sets its width and height, and makes it round if it is a circle. */
    'skeleton.item': CssPartStates['skeleton']

    snackbar: CssColor & { position: CssNoticePosition }
    /** The text of the `message` prop. */
    'snackbar.text': CssPartStates['snackbar']
    /** Around a button. */
    'snackbar.action': CssPartStates['snackbar'] & {
        /** It is the button that only closes the snackbar. */
        cancel: boolean
    }
    'snackbar.button': CssPartStates['snackbar.action']

    tag: CssColor & {
        size: CssSize | undefined
        rounded: boolean
        /** Its close button is a link, so `:disabled` doesn't say it. */
        disabled: boolean
        /** A long text is cut off. */
        ellipsis: boolean
        closable: boolean
        /** The close button is next to the tag and looks like one, and isn't inside. */
        attached: boolean
        /** The color of the close button. */
        closeType: string | undefined
        /** What `tone` is to `type`. */
        closeTone: CssColor['tone']
        /** The app has set an icon for the close button. Without one, the cross comes from CSS. */
        hasCloseIcon: boolean
    }
    /** Around the tag and its close button if they are `attached`. */
    'tag.group': CssPartStates['tag']
    'tag.text': CssPartStates['tag']
    'tag.close': CssPartStates['tag']

    taglist: {
        /** The tags are attached to each other. */
        attached: boolean
    }

    toast: CssColor & { position: CssNoticePosition }
    timepicker: {
        size: CssSize | undefined
        expanded: boolean
        /** It is always visible, without an input. */
        inline: boolean
    }
    /** Around everything in the menu. It is this part in place of `dropdown.item`. */
    'timepicker.panel': CssPartStates['dropdown.item']
    /**
     * Around the selects. It is this part in place of `field`, and has a `field.group` in it. A time
     * is written from left to right in right-to-left pages too, which Buefy's own styles see to.
     */
    'timepicker.fields': CssPartStates['field']
    /** Around a `select.box`. It is this part in place of `select.control`. */
    'timepicker.select': CssPartStates['select'] & {
        /** In right-to-left pages, Buefy's own styles move the `period` to the left of a flex row. */
        unit: 'hour' | 'minute' | 'second' | 'period'
        /** The size of the picker. `size` is the one of the select, which has none. */
        timepickerSize: CssSize | undefined
    }
    /** The colon, or what the language has between the numbers. */
    'timepicker.separator': CssPartStates['timepicker']
    'timepicker.footer': CssPartStates['timepicker']

    carousel: {
        /** It covers the page. */
        overlay: boolean
    }
    /** The native `<progress>`, which shows how many items there are. */
    'carousel.progress': CssPartStates['carousel'] & CssColor
    /** Around the items and the arrows. It has to hide what is outside. */
    'carousel.items': CssPartStates['carousel']
    /** Buefy shows and hides it. */
    'carousel.item': CssPartStates['carousel']
    'carousel.arrows': CssPartStates['carousel'] & {
        /** They are only there for the pointer, and for the focus of the keyboard. */
        hoverable: boolean
    }
    /** A button. Buefy turns its icon around in right-to-left pages, where `previous` is right. */
    'carousel.arrow': CssPartStates['icon'] &
        CssPartStates['carousel.arrows'] & { direction: 'previous' | 'next' }
    /** Says that the items don't change by themselves for now. */
    'carousel.pause': CssPartStates['carousel']
    'carousel.pause-label': CssPartStates['carousel'] & CssColor
    'carousel.indicators': CssPartStates['carousel'] & {
        background: boolean
        /** The app puts something larger than a dot in the indicators, such as pictures. */
        custom: boolean
        /** How wide such an indicator is. */
        size: CssSize | undefined
        /** They lie on the items, and not below them. */
        inside: boolean
        /** Where they lie on the items. */
        position: 'top' | 'bottom' | (string & {}) | undefined
    }
    'carousel.indicator': CssPartStates['carousel.indicators'] & { selected: boolean }
    'carousel.indicator-mark': CssPartStates['carousel.indicator'] & {
        shape: 'dots' | 'boxes' | 'lines' | (string & {}) | undefined
    }

    /** It has to hide what is outside. */
    'carousel-list': {
        /** There are slides in front of the ones it shows. */
        scrolled: boolean
        draggable: boolean
        dragging: boolean
        /** The images are gray, except for the one of the selected slide. */
        grayscale: boolean
        /** The images are see-through, except for the one of the selected slide. */
        translucent: boolean
        /** See `carousel.arrows`. */
        hoverable: boolean
    }
    /** Buefy moves it with a `transform`. No transition while `dragging`. */
    'carousel-list.slides': CssPartStates['carousel-list']
    'carousel-list.slide': CssPartStates['carousel-list'] & { selected: boolean }
    'carousel-list.arrows': CssPartStates['carousel-list']
    /** See `carousel.arrow`. */
    'carousel-list.arrow': CssPartStates['icon'] &
        CssPartStates['carousel-list'] & { direction: 'previous' | 'next' }

    collapse: {
        open: boolean
        /** Where the trigger is. */
        position: 'top' | 'bottom'
    }
    'collapse.trigger': CssPartStates['collapse']
    /** Buefy shows and hides it. */
    'collapse.content': CssPartStates['collapse']

    /** It has no states. */
    menu: Record<never, never>
    'menu.list': { hasIcon: boolean }
    'menu.label': CssPartStates['menu.list']
    /** Around a link and its submenu. It has no class without an adapter. */
    'menu.item': {
        /** Its submenu is there. Also changes with a click on an item that has none. */
        open: boolean
        selected: boolean
        disabled: boolean
        hasIcon: boolean
        /** The size of the icon. */
        size: CssSize | undefined
    }
    /** What people click. It can be a button. */
    'menu.link': CssPartStates['menu.item']
    /** Buefy shows and hides it. It has no class without an adapter. */
    'menu.submenu': CssPartStates['menu.item']

    /**
     * Its type is the color of the whole bar. For a `fixed` one, Buefy sets `has-navbar-fixed-top` or
     * `has-navbar-fixed-bottom` on `<body>`, and the same with `has-spaced-` if it is `spaced`.
     */
    navbar: CssColor & {
        /** The menu is unfolded. Only matters where the screen is narrow. */
        open: boolean
        transparent: boolean
        fixed: 'top' | 'bottom' | undefined
        centered: boolean
        spaced: boolean
        shadow: boolean
    }
    'navbar.brand': CssPartStates['navbar']
    /** The button that unfolds the menu on a narrow screen. It has four empty `<span>` inside. */
    'navbar.burger': CssPartStates['navbar']
    /** Show it on a wide screen, and only if it is `open` on a narrow one. */
    'navbar.menu': CssPartStates['navbar']
    'navbar.start': CssPartStates['navbar']
    'navbar.end': CssPartStates['navbar']
    'navbar.item': {
        selected: boolean
        /** It is in the menu of a dropdown. */
        inDropdown: boolean
    }
    'navbar.dropdown': {
        open: boolean
        /** It opens with the pointer, which only CSS does: Buefy doesn't make it `open` then. */
        hoverable: boolean
        /** Which side of the link the menu lines up with. */
        side: 'left' | 'right'
        boxed: boolean
        /** The link has no arrow. */
        arrowless: boolean
        /** On a narrow screen, the menu only shows while it is `open`. Otherwise it always does. */
        collapsible: boolean
    }
    'navbar.dropdown-link': CssPartStates['navbar.dropdown']
    /** Show it if it is `open`, or `hoverable` and under the pointer. Buefy doesn't hide it. */
    'navbar.dropdown-menu': CssPartStates['navbar.dropdown']

    pagination: {
        size: CssSize | undefined
        rounded: boolean
        /** It says which items are shown, and has no buttons for pages. */
        simple: boolean
        position: 'centered' | 'right' | (string & {}) | undefined
        /** People can type a page. */
        hasInput: boolean
        inputPosition: 'left' | 'right' | undefined
    }
    /** For a page, or for the previous or next one. Often a link, which has no `:disabled`. */
    'pagination.button': CssPartStates['pagination'] & {
        /** It is the one of the current page. */
        selected: boolean
        disabled: boolean
        /** Missing for the button of a page. */
        direction: 'previous' | 'next' | undefined
    }
    /** In the previous and the next button. Buefy turns it around in right-to-left pages. */
    'pagination.icon': CssPartStates['icon'] & {
        direction: 'previous' | 'next'
        /** The size of the pagination. `size` is the one of the icon. */
        controlSize: CssSize | undefined
    }
    /** Around the input. It is also there without one. */
    'pagination.control': CssPartStates['pagination']
    'pagination.input': CssPartStates['pagination']
    'pagination.info': CssPartStates['pagination']
    'pagination.list': CssPartStates['pagination']
    'pagination.ellipsis': CssPartStates['pagination']

    sidebar: CssColor & {
        position: 'fixed' | 'absolute' | 'static'
        side: 'left' | 'right'
        fullHeight: boolean
        fullWidth: boolean
        /** It is narrow for now, and only has room for icons. */
        reduced: boolean
        /** A `reduced` one gets wide under the pointer, in CSS. */
        expandOnHover: boolean
        /** It lies above the page then. */
        expandFixed: boolean
        /** It waits before it gets wide, and isn't `reduced` any more then. Not with `:hover`. */
        delayed: boolean
        /** What happens on a phone. This is the setting, so put the look into a media query. */
        mobile: 'reduce' | 'hide' | 'fullwidth' | (string & {}) | undefined
    }
    'sidebar.background': CssPartStates['sidebar']
    /** The sidebar that people see. Buefy shows and hides it. */
    'sidebar.content': CssPartStates['sidebar']
    'sidebar.close': CssPartStates['sidebar']

    steps: CssColor & {
        size: CssSize | undefined
        vertical: boolean
        /** Only for `vertical` ones. */
        position: 'right' | (string & {}) | undefined
        /** Where the title of a step is, seen from its marker. */
        labelPosition: 'bottom' | 'right' | 'left'
        rounded: boolean
        animated: boolean
        /** What a phone shows: `minimalist` only the current step, `compact` only its title. */
        mobileMode: 'minimalist' | 'compact' | undefined
    }
    'steps.nav': CssPartStates['steps']
    'steps.list': CssPartStates['steps']
    /** `type` is the one of the step, or else of all. The same for what is in it. */
    'steps.item': CssPartStates['steps'] & {
        selected: boolean
        /** It is before the selected one. */
        completed: boolean
        clickable: boolean
    }
    'steps.link': CssPartStates['steps.item']
    /** The number or icon of a step. */
    'steps.marker': CssPartStates['steps.item']
    'steps.details': CssPartStates['steps.item']
    'steps.title': CssPartStates['steps.item']
    /** Around the content of all steps. */
    'steps.content': CssPartStates['steps'] & {
        /** One content replaces another one. Hide what is outside then. */
        transitioning: boolean
    }
    /** The content of one step. Buefy shows and hides it. */
    'steps.panel': CssPartStates['steps']
    'steps.navigation': CssPartStates['steps']
    'steps.navigation-button': CssPartStates['steps'] & {
        direction: 'previous' | 'next'
        disabled: boolean
    }
    /** Buefy turns it around in right-to-left pages. */
    'steps.navigation-icon': CssPartStates['icon'] & {
        direction: 'previous' | 'next'
        /** The size of the steps. `size` is the one of the icon. */
        controlSize: CssSize | undefined
    }

    tabs: {
        /** The look from the `type` prop, which isn't a color here. */
        variant: 'boxed' | 'toggle' | 'toggle-rounded' | (string & {}) | undefined
        size: CssSize | undefined
        vertical: boolean
        position: 'centered' | 'right' | (string & {}) | undefined
        expanded: boolean
        /** They go on in the next line if there is no room. */
        multiline: boolean
    }
    /** Around the list of tabs, and what the app puts next to it. */
    'tabs.nav': CssPartStates['tabs']
    /** It has no class without an adapter. The same for `tabs.link`. */
    'tabs.list': CssPartStates['tabs']
    'tabs.item': CssPartStates['tabs'] & { selected: boolean; disabled: boolean }
    /** What people click. */
    'tabs.link': CssPartStates['tabs.item']
    /** Around the content of all tabs. */
    'tabs.content': CssPartStates['tabs'] & {
        /** One content replaces another one. Hide what is outside then. */
        transitioning: boolean
    }
    /** The content of one tab. Buefy shows and hides it. */
    'tabs.panel': CssPartStates['tabs']

    'theme-switcher': CssColor & {
        size: CssSize | undefined
        /** Missing if the app renders the choices itself. */
        variant: 'icons' | 'toggle' | 'swap' | 'buttons' | 'radio' | 'dropdown' | undefined
    }
    /** Only for `icons`: around the input and the icon of a theme. */
    'theme-switcher.option': CssPartStates['theme-switcher']
    /** Only for `icons`. It has to cover the option without being seen, to get the clicks. */
    'theme-switcher.input': CssPartStates['theme-switcher']
    /** `type` is the one of the switcher. */
    'theme-switcher.icon': CssPartStates['icon'] & {
        variant: CssPartStates['theme-switcher']['variant']
        /** The size of the switcher. `size` is the one of the icon, which is smaller. */
        controlSize: CssSize | undefined
    }
    /** Only for screen readers, so it has to be out of sight, but not `display: none`. */
    'theme-switcher.hidden-label': CssPartStates['theme-switcher']
    /** Around the radio buttons, which are attached to each other. */
    'theme-switcher.buttons': CssPartStates['theme-switcher']
    /** In the dropdown, around the radios. */
    'theme-switcher.menu': CssPartStates['theme-switcher']

    /** With `append-to-body`, also the element around the content in the body. */
    tooltip: CssPartStates['tooltip.content'] & {
        /** It is the element around the content in the body, and not the root. */
        inBody: boolean
    }
    /**
     * Buefy shows and hides it. Give it `position: absolute`, and place it outside of `tooltip`, on
     * the side that `position` says. Buefy measures the gap between them, to find the best side.
     */
    'tooltip.content': CssColor & {
        size: CssSize | undefined
        /** Missing until it opens for the first time. Place it on the top then. */
        position: 'top' | 'bottom' | 'left' | 'right' | undefined
        always: boolean
        square: boolean
        /** There is a dashed line below the trigger. */
        dashed: boolean
        /** The text can have several lines. Only then, `size` says how wide it is. */
        multiline: boolean
    }
    'tooltip.trigger': CssPartStates['tooltip.content']

    /** All parts of a tree also keep a name that starts with `b-tree`, and its styles. */
    tree: {
        size: CssSize | undefined
        selectionMode: 'none' | 'single' | 'multiple' | 'checkbox'
    }
    /** What shows without any nodes. */
    'tree.empty': CssPartStates['tree']
    /** Around a node and its children. */
    'tree.node': CssPartStates['tree'] & {
        /** Its children are there, or still `loading`. */
        open: boolean
        selected: boolean
        disabled: boolean
        loading: boolean
        /** Its children couldn't be loaded. */
        failed: boolean
        /** It can be opened. */
        expandable: boolean
    }
    /** The line of a node. */
    'tree.content': CssPartStates['tree.node']
    /** Also there to keep the place. Hide it if the node is neither `expandable` nor `loading`. */
    'tree.toggle': CssPartStates['tree.node']
    /** Buefy turns it around in right-to-left pages, and lets it spin if nothing else does. */
    'tree.toggle-icon': CssPartStates['icon'] &
        Omit<CssPartStates['tree.node'], 'size'> & { controlSize: CssSize | undefined }
    /** Around a checkbox, which is a `checkbox` with its own parts. */
    'tree.checkbox': CssPartStates['tree.node']
    'tree.icon': CssPartStates['icon'] &
        Omit<CssPartStates['tree.node'], 'size'> & { controlSize: CssSize | undefined }
    'tree.label': CssPartStates['tree.node']
    'tree.error': CssPartStates['tree.node']
    'tree.error-icon': CssPartStates['icon'] &
        Omit<CssPartStates['tree.node'], 'size'> & { controlSize: CssSize | undefined }
    'tree.children': CssPartStates['tree.node']

    table: {
        bordered: boolean
        striped: boolean
        narrowed: boolean
        /** A row shows that the pointer is on it. */
        hoverable: boolean
        /** It can be sorted by several columns at once. */
        sortMultiple: boolean
        /**
         * On a phone, each row is a card. This is the setting and also `true` on a wide screen, so
         * put the look into a media query. A cell has its label in `data-label`.
         */
        mobileCards: boolean
        /** Each row is a card on all screens. */
        cardLayout: boolean
        stickyHeader: boolean
        /** It scrolls to the side if it is too wide. Without it, also on a phone. */
        scrollable: boolean
    }
    /** Around the `<table>`. It is what scrolls. */
    'table.wrapper': CssPartStates['table']
    /** The `<table>`. Cells without a part, such as the empty ones in the header, need it. */
    'table.table': CssPartStates['table'] & {
        /** There are no rows. */
        empty: boolean
    }
    'table.caption': CssPartStates['table'] & {
        /** Otherwise, only screen readers get it. Don't use `display: none` then. */
        visible: boolean
    }
    'table.header-cell': CssPartStates['table.cell'] & {
        sortable: boolean
        /** People can select its text. */
        selectable: boolean
        /** The table is sorted by it. The attribute `aria-sort` has the direction. */
        sorted: boolean
    }
    /** Around the text and the arrow in a header. */
    'table.header-content': CssPartStates['table.header-cell']
    'table.sort-icon': CssPartStates['icon'] & {
        desc: boolean
        /** The table is sorted by this column. Keep the room of the arrow if it isn't. */
        visible: boolean
        /** The text of its column is on the right. */
        numeric: boolean
    }
    /** Around the arrow, its number and the button, if the table is sorted by several columns. */
    'table.multi-sort': CssPartStates['table']
    'table.multi-sort-icon': CssPartStates['icon'] & { desc: boolean }
    /** The button that no longer sorts by this column. It has no text and no icon. */
    'table.multi-sort-remove': CssPartStates['table']
    'table.subheading-row': CssPartStates['table']
    'table.subheading-cell': CssPartStates['table.cell']
    'table.subheading-content': CssPartStates['table.cell']
    /** In the row with the fields to search. */
    'table.search-cell': CssPartStates['table.cell']
    'table.search-content': CssPartStates['table.cell']
    'table.checkbox-cell': CssPartStates['table'] & {
        sticky: boolean
        /** It is in the header, and its checkbox is for all rows. */
        header: boolean
    }
    /** The table asks once for all rows with the same state. So for all parts in them. */
    'table.row': CssPartStates['table'] & { selected: boolean; checked: boolean }
    /** The cell with the button that shows the details of a row. */
    'table.toggle-cell': CssPartStates['table']
    'table.toggle-icon': CssPartStates['icon'] & {
        /** The details are open. Its arrow points to the right otherwise. */
        open: boolean
    }
    'table.cell': CssPartStates['table'] & {
        /** It has numbers, which are on the right. */
        numeric: boolean
        centered: boolean
        /**
         * It stays in view. Its `left` is in `style`. In a right-to-left page it needs
         * `left: auto !important; right: var(--b-table-sticky-start, 0)`.
         */
        sticky: boolean
    }
    'table.detail-row': CssPartStates['table']
    'table.detail-content': CssPartStates['table']
    'table.empty-row': CssPartStates['table']
    'table.footer-row': CssPartStates['table']
    /** A copy of what a finger drags. It has its place in `style`, and no pointer events. */
    'table.drag-image': CssPartStates['table']
    /** The `<table>` around the copy of a row. */
    'table.drag-table': CssPartStates['table']
    /** Around the pages and the slots next to them. It has no states, like the parts in it. */
    'table.pagination': Record<never, never>
    'table.pagination-start': Record<never, never>
    'table.pagination-end': Record<never, never>
    'table.pagination-item': Record<never, never>
    /** To sort the cards on a phone, where the header is missing. Hide it on a wide screen. */
    'table.mobile-sort': { sortMultiple: boolean }
    /** Around the select and its buttons. */
    'table.mobile-sort-group': CssPartStates['table.mobile-sort']
    'table.mobile-sort-control': CssPartStates['table.mobile-sort']
    'table.mobile-sort-button': CssPartStates['table.mobile-sort']
    'table.mobile-sort-icon': CssPartStates['icon'] & { desc: boolean }

    upload: CssColor & {
        rounded: boolean
        expanded: boolean
        loading: boolean
        /** The pointer is over the place to drop files, with or without one. */
        hovered: boolean
        /** There is a place to drop files. Otherwise, the app puts a button into it. */
        dragDrop: boolean
    }
    'upload.dropzone': CssPartStates['upload']
    /** The native input. Hide it, but not with `display: none`: it has the focus. */
    'upload.input': CssPartStates['upload']
}

/**
 * The name of a part, such as `input.icon`.
 *
 * @public
 */
export type CssPartName = keyof CssPartStates

/**
 * What an adapter gets for one element. A `switch` over `name` tells TypeScript which `state` it is.
 *
 * @public
 */
export type CssPart<Name extends CssPartName = CssPartName> = {
    [N in Name]: {
        name: N
        state: CssPartStates[N]
        /** What Buefy would use, without the classes of the app. */
        classes: string[]
    }
}[Name]

/**
 * Gives the classes of a part, for the look of another CSS framework. Pass it to
 * {@link defineCssAdapter}.
 *
 * @remarks
 * Experimental: this can change in any release.
 *
 * It replaces the classes of Buefy. Those of the app, in `class` and in props such as
 * `custom-class`, always stay. So do the names of Buefy that start with `b-`.
 *
 * It runs for each element, and again when its state changes, also on a server. So it has to be
 * fast, and to give the same answer for the same state. Vue keeps the answer until then.
 *
 * Don't use `dropdown-menu`, `dropdown-trigger`, `dropdown-item`, `has-link` or `modal` for another
 * part than the one that has the class without an adapter. Scripts also find the elements of apps
 * by these names.
 *
 * Some classes never come here, and need CSS next to the adapter: `is-clipped` and
 * `is-clipped-touch` on `<html>` and `is-noscroll` on `<body>`, which keep the page from scrolling,
 * `has-navbar-fixed-top` and the like on `<body>`, which make room for a fixed navbar, and the names
 * of transitions, such as `fade-enter-active`.
 *
 * @returns Nothing for a part that it doesn't know. The next adapter of a list is asked then, and at
 * the end the classes of Buefy stay. An empty text or list is for no classes.
 * @public
 */
export type CssAdapterFunction = (
    part: CssPart,
) => string | (string | false | null | undefined)[] | null | undefined
