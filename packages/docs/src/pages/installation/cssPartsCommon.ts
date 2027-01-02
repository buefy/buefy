import type { CssPartName, CssPartStates } from 'buefy'

/** What a state means. Empty if its name says it: it is then `true` or `false`. */
export type Texts<Name extends CssPartName> = Record<keyof CssPartStates[Name], string>

/** For each part that stands for a set of states: what they mean. */
export type States = { [Name in CssPartName]?: Texts<Name> }

export type Parts = {
    [Name in CssPartName]: [
        /** The parts that stand for the sets of states that this one gets. */
        from: CssPartName | CssPartName[] | undefined,
        what: string,
        /** The states that are in none of these sets. */
        own?: Partial<Texts<Name>>,
    ]
}

export const color = {
    type: 'Such as <code>primary</code>',
    tone: '<code>light</code>, <code>dark</code>',
}
export const size =
    '<code>small</code>, <code>normal</code>, <code>medium</code>, <code>large</code>'
export const inBody = 'With <code>append-to-body</code>: it is in the body'
export const controlSize = 'The size of the control. <code>size</code> is the one of the icon'
export const native = 'The native input'
