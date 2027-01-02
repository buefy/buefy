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
 * A part is an element that has a class without an adapter, or a native control. Components that
 * aren't here keep Buefy's classes for now.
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
 * and the names of transitions, such as `fade-enter-active`.
 *
 * @returns Nothing for a part that it doesn't know. The next adapter of a list is asked then, and at
 * the end the classes of Buefy stay. An empty text or list is for no classes.
 * @public
 */
export type CssAdapterFunction = (
    part: CssPart,
) => string | (string | false | null | undefined)[] | null | undefined
