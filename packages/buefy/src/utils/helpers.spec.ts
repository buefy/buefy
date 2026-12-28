import { describe, expect, it, onTestFinished, vi } from 'vitest'
import {
    escapeRegExpChars,
    getValueByPath,
    indexOf,
    matchWithGroups,
    merge,
    multiColumnSort,
    removeElement,
    findStatusColor,
    toCssWidth,
    translateTouchAsDragEvent,
} from './helpers'

describe('helpers', () => {
    describe('multiColumnSort', () => {
        const day = (n: number) => new Date(2024, 0, n)
        type Order = 'asc' | 'desc'

        it.each([
            ['texts', ['b', 'A', 'a', 'C', 'B'], ['A', 'a', 'b', 'B', 'C']],
            ['numbers', [3, NaN, -1, 20, 3], [-1, 3, 3, 20, NaN]],
            ['dates', [day(3), day(1), day(2)], [day(1), day(2), day(3)]],
            [
                'missing values',
                [null, 'b', undefined, '', NaN, 'a'],
                ['', 'a', 'b', null, undefined, NaN],
            ],
        ])('sorts %s and keeps the order of equal ones', (_title, values, sorted) => {
            const rows = values.map((value) => ({ nested: { value } }))
            const sort = (order: Order) =>
                multiColumnSort<{ value: unknown }>(rows, [{ field: 'nested.value', order }])
            expect(sort('asc').map((row) => row.nested.value)).toEqual(sorted)
            const isMissing = (value: unknown) => value == null || Number.isNaN(value)
            const missing = values.filter(isMissing)
            const first = sort('desc').slice(0, missing.length)
            expect(first.map((row) => row.nested.value)).toEqual(missing)
        })

        it('reads each value once', () => {
            let reads = 0
            const rows = [5, 3, 8, 1, 9, 2, 7].map((n) => ({
                get n() {
                    reads++
                    return n
                },
            }))
            const sorted = multiColumnSort(rows, [{ field: 'n', order: 'desc' }])
            expect(reads).toBe(rows.length)
            expect(sorted.map(({ n }) => n)).toEqual([9, 8, 7, 5, 3, 2, 1])
        })

        describe('with rows that are undefined', () => {
            const [one, two] = [{ v: 1 }, { v: 2 }]
            const rows = [two, undefined, null, one, undefined] as Record<string, number>[]

            it.each<[Order, unknown[]]>([
                ['asc', [one, two, null, undefined, undefined]],
                ['desc', [null, two, one, undefined, undefined]],
            ])('puts them last, but not null: %s', (order, sorted) => {
                expect(multiColumnSort(rows, [{ field: 'v', order }])).toEqual(sorted)
                const several = [
                    { field: 'other', order },
                    { field: 'v', order },
                ]
                expect(multiColumnSort(rows, several)).toEqual(sorted)
            })

            it('does not pass them to customSort', () => {
                const customSort = (a: Record<string, number>, b: Record<string, number>) =>
                    b.v - a.v
                const withoutNull = rows.filter((row) => row !== null)
                expect(multiColumnSort(withoutNull, [{ order: 'asc', customSort }])).toEqual([
                    two,
                    one,
                    undefined,
                    undefined,
                ])
            })

            it('sorts nothing with only one other row', () => {
                expect(
                    multiColumnSort([undefined as never, one], [{ field: 'v', order: 'desc' }]),
                ).toEqual([one, undefined])
            })
        })

        it('passes the rows themselves to customSort', () => {
            const rows = [
                { a: 1, b: 1 },
                { a: 1, b: 2 },
                { a: 0, b: 3 },
            ]
            const customSort = vi.fn((a: Record<string, number>, b: Record<string, number>) =>
                Math.sign(b.b - a.b),
            )
            const sorted = multiColumnSort(rows, [
                { field: 'a', order: 'asc' },
                { order: 'desc', customSort },
            ])
            expect(sorted).toEqual([rows[2], rows[1], rows[0]])
            expect(rows).toContain(customSort.mock.calls[0][0])
            expect(customSort.mock.calls[0]).toHaveLength(3)
        })
    })

    describe('getValueByPath', () => {
        it('get value of an object property/path even if it is nested', () => {
            const obj = {
                val1: 'val1',
                val2: {
                    val21: 'val21',
                },
                val3: {
                    val31: {
                        val311: 'val311',
                    },
                },
            }

            expect(getValueByPath(obj, 'val1')).toBe('val1')
            expect(getValueByPath(obj, 'val2.val21')).toBe('val21')
            expect(getValueByPath(obj, 'val3.val31.val311')).toBe('val311')
        })
    })

    describe('indexOf', () => {
        it('get index of an array element using equality function', () => {
            type Obj = {
                id: number
            }
            const obj1 = {
                id: 1,
            }
            const obj2 = {
                id: 2,
            }
            const obj3 = {
                id: 3,
            }
            const obj4 = {
                id: 4,
            }
            const obj5 = {
                id: 5,
            }
            const arr = [obj1, obj2, obj3, obj4]
            const fnc = (obj1: Obj, obj2: Obj) => {
                return obj1.id === obj2.id
            }

            expect(indexOf(arr, obj1, fnc)).toBe(0)
            expect(indexOf(arr, obj2, fnc)).toBe(1)
            expect(indexOf(arr, obj3, fnc)).toBe(2)
            expect(indexOf(arr, obj4, fnc)).toBe(3)
            expect(indexOf(arr, obj5, fnc)).toBe(-1)
            expect(indexOf(null, obj1, fnc)).toBe(-1)
            expect(indexOf(arr, obj1)).toBe(0)
        })
    })

    describe('merge', () => {
        describe('shallow merges', () => {
            it('merges objects', () => {
                const a = { a: 'discard' }
                const b = { a: 'test' }
                expect(merge(a, b)).toEqual({ a: 'test' })
            })

            it('extends objects', () => {
                const a = { a: 'test' }
                const b = { b: 'test' }
                expect(
                    merge<{
                        a?: string
                        b?: string
                    }>(a, b),
                ).toEqual({ a: 'test', b: 'test' })
            })

            it('extends a property with an object overriding missing', () => {
                const a = { a: 'test' }
                const b = { b: { c: 'test' } }
                expect(
                    merge<{
                        a?: string
                        b?: { c: string }
                    }>(a, b),
                ).toEqual({ a: 'test', b: { c: 'test' } })
            })

            it('replaces a property with an object overriding string', () => {
                const a = { b: 'whatever', a: 'test' }
                const b = { b: { c: 'test' } }
                expect(
                    merge<{
                        a?: string
                        b: string | { c: string }
                    }>(a, b),
                ).toEqual({ a: 'test', b: { c: 'test' } })
            })
        })

        describe('deep merges', () => {
            it('keeps null if both are null', () => {
                type Option = { test: { a: string } | null }
                const a: Option = { test: null }
                expect(merge<Option>(a, { test: null }, true)).toEqual({ test: null })
                expect(
                    merge<{ inner: Option }>({ inner: a }, { inner: { test: null } }, true),
                ).toEqual({ inner: { test: null } })
            })

            it('keeps an object instead of null', () => {
                type Option = { test: { a: string } | null }
                expect(merge<Option>({ test: { a: 'test' } }, { test: null }, true)).toEqual({
                    test: { a: 'test' },
                })
            })

            it('merges objects', () => {
                const a = { test: { a: 'discard', b: 'test' } }
                const b = { test: { a: 'test' } }
                expect(merge(a, b, true)).toEqual({ test: { a: 'test', b: 'test' } })
            })

            it('extends objects', () => {
                const a = { test: { a: 'test' } }
                const b = { test: { b: 'test' } }
                expect(
                    merge<{
                        test: {
                            a?: string
                            b?: string
                        }
                    }>(a, b, true),
                ).toEqual({ test: { a: 'test', b: 'test' } })
            })

            it('extends a property with an object', () => {
                const a = { test: { a: 'test' } }
                const b = { test: { b: { c: 'test' } } }
                expect(
                    merge<{
                        test: {
                            a?: string
                            b?: { c: string }
                        }
                    }>(a, b, true),
                ).toEqual({ test: { a: 'test', b: { c: 'test' } } })
            })

            it('replaces a property with an object', () => {
                const a = { test: { b: 'whatever', a: 'test' } }
                const b = { test: { b: { c: 'test' } } }
                expect(
                    merge<{
                        test: {
                            a?: string
                            b: string | { c: string }
                        }
                    }>(a, b, true),
                ).toEqual({ test: { a: 'test', b: { c: 'test' } } })
            })

            it('replaces a property with an object with nested partial object', () => {
                const a = {
                    test: {
                        a: 'test-1',
                        b: 'whatever',
                    },
                }
                const b = {
                    test: {
                        b: 'test-2',
                    },
                }
                expect(
                    merge<{
                        test: {
                            a: string
                            b: string
                        }
                    }>(a, b, true),
                ).toEqual({
                    test: {
                        a: 'test-1',
                        b: 'test-2',
                    },
                })
            })
        })
    })

    describe('escapeRegExpChars', () => {
        it('escape regex characters', () => {
            const initial = 'All of these should be escaped: \\ ^ $ * + ? . ( ) | { } [ ]'
            const expected =
                'All of these should be escaped: \\\\ \\^ \\$ \\* \\+ \\? \\. \\( \\) \\| \\{ \\} \\[ \\]'

            expect(escapeRegExpChars(null)).toBeNull()
            expect(escapeRegExpChars(initial)).toBe(expected)
        })
    })

    describe('removeElement', () => {
        it('calls remove function from the element if it exists', () => {
            const elm = {
                remove: vi.fn(),
            }

            removeElement(elm as unknown as Element)
            expect(elm.remove).toHaveBeenCalled()
        })

        it('calls parentNode.removeChild function from the element if it exists', () => {
            const elm = {
                parentNode: {
                    removeChild: vi.fn(),
                },
            }

            removeElement(elm as unknown as Element)
            expect(elm.parentNode.removeChild).toHaveBeenCalled()
        })
    })

    describe('toCssWidth', () => {
        it('should return "200px" for 200', () => {
            expect(toCssWidth(200)).toBe('200px')
        })

        it('should return "1.5em" for "1.5em"', () => {
            expect(toCssWidth('1.5em')).toBe('1.5em')
        })

        it('should return "NaN" for NaN', () => {
            expect(toCssWidth(NaN)).toBe('NaN')
        })

        it('should return null for undefined', () => {
            expect(toCssWidth(undefined)).toBeNull()
        })
    })

    describe('matchWithGroups', () => {
        describe('with pattern = "((?!=<year>)\\d+)/((?!=<month>)\\d+)/((?!=<day>)\\d+)"', () => {
            const pattern = '((?!=<year>)\\d+)/((?!=<month>)\\d+)/((?!=<day>)\\d+)'

            it('should return {year:"2024",month:"02",day:"14"} for "2024/02/14"', () => {
                expect(matchWithGroups(pattern, '2024/02/14')).toEqual({
                    year: '2024',
                    month: '02',
                    day: '14',
                })
            })

            it('should return {year:null,month:null,day:null} for "2024-02-14"', () => {
                expect(matchWithGroups(pattern, '2024-02-14')).toEqual({
                    year: null,
                    month: null,
                    day: null,
                })
            })
        })

        describe('with pattern = "year=(\\d+)/month=(\\d+)/day=(\\d+)" (invalid pattern)', () => {
            const pattern = 'year=(\\d+)/month=(\\d+)/day=(\\d+)'

            it('should throw Error for "2024/02/14"', () => {
                expect(() => matchWithGroups(pattern, '2024/02/14')).toThrow()
            })
        })
    })

    // #4059
    describe('findStatusColor', () => {
        it.each([
            ['is-danger', 'is-danger'],
            ['is-danger is-light', 'is-danger'],
            ['is-light  is-info', 'is-info'],
            ['is-primary', undefined],
            ['', undefined],
            [undefined, undefined],
            [{ 'is-danger': true }, undefined],
        ])('finds the status color in %o', (type, expected) => {
            expect(findStatusColor(type)).toBe(expected)
        })
    })

    // #4687
    describe('translateTouchAsDragEvent', () => {
        // jsdom has neither `DragEvent` nor `DataTransfer`
        const translate = (event: object, target?: Element) => {
            vi.stubGlobal('DataTransfer', class {})
            vi.stubGlobal(
                'DragEvent',
                class {
                    constructor(type: string, init: object) {
                        Object.assign(this, init, { type })
                    }
                },
            )
            onTestFinished(() => {
                vi.unstubAllGlobals()
            })
            return translateTouchAsDragEvent(event as TouchEvent, { type: 'dragover', target })
        }
        const elementAt = (left: number, top: number) => {
            const element = document.createElement('td')
            element.getBoundingClientRect = () => ({ left, top }) as DOMRect
            return element
        }
        const finger = { screenX: 45, screenY: 178, clientX: 45, clientY: 78 }

        it('has the position of the finger, also with another target', () => {
            const event = { target: elementAt(10, 20), touches: [finger] }

            expect(translate(event, elementAt(31, 64))).toMatchObject(finger)
        })

        it('takes over the view, which `pageX` and `pageY` need', () => {
            const event = { view: window, touches: [finger] }

            expect(translate(event).view).toBe(window)
        })
    })
})
