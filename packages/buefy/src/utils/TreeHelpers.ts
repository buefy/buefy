import { toRaw } from 'vue'

export interface TreeFieldMapping {
    label: string
    children: string
    isLeaf: string
    id: string
    disabled: string
}

export const DEFAULT_FIELDS: TreeFieldMapping = {
    label: 'label',
    children: 'children',
    isLeaf: 'isLeaf',
    id: 'id',
    disabled: 'disabled',
}

export type TreeNodeData = Record<string, unknown>

export type SelectionMode = 'none' | 'single' | 'multiple' | 'checkbox'

export type CheckState = 'checked' | 'unchecked' | 'indeterminate'

export function mergeFields(partial?: Partial<TreeFieldMapping>): TreeFieldMapping {
    return { ...DEFAULT_FIELDS, ...partial }
}

export function getLabel(data: TreeNodeData, fields: TreeFieldMapping): string {
    return String(data[fields.label] ?? '')
}

export function getChildren(
    data: TreeNodeData,
    fields: TreeFieldMapping,
): TreeNodeData[] | undefined {
    const val = data[fields.children]
    return Array.isArray(val) ? (val as TreeNodeData[]) : undefined
}

export function getIsLeaf(data: TreeNodeData, fields: TreeFieldMapping): boolean {
    const val = data[fields.isLeaf]
    return val !== undefined ? Boolean(val) : false
}

export function getNodeKey(data: TreeNodeData, fields: TreeFieldMapping): unknown {
    return data[fields.id]
}

export function isNodeDisabled(data: TreeNodeData, fields: TreeFieldMapping): boolean {
    return Boolean(data[fields.disabled])
}

/**
 * The children of a node, also if they were loaded later. Its own children come first, like in
 * the rendered tree.
 *
 * @param lazyChildren - Children loaded later, by the key of their parent.
 */
function getKnownChildren(
    data: TreeNodeData,
    fields: TreeFieldMapping,
    lazyChildren: Record<string, TreeNodeData[]>,
): TreeNodeData[] | undefined {
    const own = getChildren(data, fields)
    return own?.length ? own : lazyChildren[String(getNodeKey(data, fields))]
}

export function getDescendantKeys(
    data: TreeNodeData,
    fields: TreeFieldMapping,
    lazyChildren: Record<string, TreeNodeData[]> = Object.create(null),
): unknown[] {
    const children = getKnownChildren(data, fields, lazyChildren)
    if (!children) return []
    const keys: unknown[] = []
    for (const child of children) {
        const k = getNodeKey(child, fields)
        if (k !== undefined && k !== null) keys.push(k)
        keys.push(...getDescendantKeys(child, fields, lazyChildren))
    }
    return keys
}

/** For {@link hasKey}. Searching the array for each node takes too long in a big tree (#4760). */
export function toKeySet(keys: unknown[]): Set<unknown> {
    return new Set(keys.map((key) => toRaw(key)))
}

/** Like `includes()`, also when a key is an object and Vue wraps one of the two in a proxy. */
export function hasKey(keys: Set<unknown>, key: unknown): boolean {
    return keys.has(toRaw(key))
}

/**
 * The states of the nodes and of everything below them, by node without its proxy. A parent gets
 * its state from its children, so all states together take one pass (#4760).
 *
 * @param checkedKeys - Made with {@link toKeySet}.
 */
export function computeCheckStates(
    nodes: TreeNodeData[],
    checkedKeys: Set<unknown>,
    fields: TreeFieldMapping,
    lazyChildren: Record<string, TreeNodeData[]> = Object.create(null),
): Map<TreeNodeData, CheckState> {
    const states = new Map<TreeNodeData, CheckState>()
    const addState = (node: TreeNodeData): CheckState => {
        const children = getKnownChildren(node, fields, lazyChildren)
        let state: CheckState
        if (!children?.length) {
            state = hasKey(checkedKeys, getNodeKey(node, fields)) ? 'checked' : 'unchecked'
        } else {
            const childStates = new Set(children.map(addState))
            state = childStates.size === 1 ? [...childStates][0] : 'indeterminate'
        }
        states.set(toRaw(node), state)
        return state
    }
    nodes.forEach(addState)
    return states
}

/** The state of one node. For many nodes, use {@link computeCheckStates}. */
export function computeCheckState(
    data: TreeNodeData,
    checkedKeys: unknown[],
    fields: TreeFieldMapping,
    lazyChildren?: Record<string, TreeNodeData[]>,
): CheckState {
    const states = computeCheckStates([data], toKeySet(checkedKeys), fields, lazyChildren)
    return states.get(toRaw(data))!
}

export function addToChecked(keys: unknown[], toAdd: unknown[]): unknown[] {
    const set = new Set(keys)
    for (const k of toAdd) set.add(k)
    return Array.from(set)
}

export function removeFromChecked(keys: unknown[], toRemove: unknown[]): unknown[] {
    const set = new Set(toRemove)
    return keys.filter((k) => !set.has(k))
}

export function matchesFilter(
    data: TreeNodeData,
    filter: string | ((node: TreeNodeData) => boolean),
    fields: TreeFieldMapping,
): boolean {
    if (typeof filter === 'function') return filter(data)
    const label = getLabel(data, fields).toLowerCase()
    return label.includes(filter.toLowerCase())
}

export function nodeOrDescendantMatches(
    data: TreeNodeData,
    filter: string | ((node: TreeNodeData) => boolean),
    fields: TreeFieldMapping,
    lazyChildren: Record<string, TreeNodeData[]> = Object.create(null),
): boolean {
    if (matchesFilter(data, filter, fields)) return true
    const children = getKnownChildren(data, fields, lazyChildren)
    if (!children) return false
    return children.some((c) => nodeOrDescendantMatches(c, filter, fields, lazyChildren))
}
