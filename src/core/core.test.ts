import { describe, expect, it } from 'vitest'
import { guessCategory } from './categories'
import { addItems, createList, emptyState, saveItem, startShopping, toItem } from './lists'
import { formatAmount, lineTotal, parseAmount, parseQty } from './money'
import { parseLine } from './parse'
import { State } from './schema'
import { budgetStatus, crossesBudget, totals } from './totals'

describe('money', () => {
  it.each([
    ['11.5', 1150], ['1,250.50', 125050], ['12,5', 1250], ['١٢٫٥٠', 1250], ['0', 0], ['100000', 10_000_000],
    ['100000.01', null], ['1.234', null], ['abc', null], ['', null], ['-5', null], ['.', null],
  ])('reads %s', (text, expected) => expect(parseAmount(text)).toBe(expected))

  it('rounds half up to the nearest halala', () => {
    expect(lineTotal(333, 1500)).toBe(500) // 499.5
    expect(lineTotal(599, 250)).toBe(150) // 149.75
    expect(lineTotal(1150, 2000)).toBe(2300)
  })
  it('checks quantities by unit', () => {
    expect(parseQty('1.5', 'kg')).toBe(1500)
    expect(parseQty('1.5', 'each')).toBeNull()
    expect(parseQty('0', 'each')).toBeNull()
  })
  it('shows two decimals', () => expect(formatAmount(125050)).toBe('1,250.50'))
})

describe('parseLine', () => {
  const each = { unit: 'each', guess: false }
  it.each([
    ['Milk', { ...each, name: 'Milk', qty: 1000, price: null }],
    ['Milk 11.50', { ...each, name: 'Milk', qty: 1000, price: 1150 }],
    ['Milk 2 x 11.50', { ...each, name: 'Milk', qty: 2000, price: 1150 }],
    ['2x milk 11.50', { ...each, name: 'milk', qty: 2000, price: 1150 }],
    ['Milk 11.50 x2', { ...each, name: 'Milk', qty: 2000, price: 1150 }],
    ['Milk x3', { ...each, name: 'Milk', qty: 3000, price: null }],
    ['Milk ~12', { ...each, name: 'Milk', qty: 1000, price: 1200, guess: true }],
    ['Milk 12 SAR', { ...each, name: 'Milk', qty: 1000, price: 1200 }],
    ['Rice 5 kg', { ...each, name: 'Rice 5 kg', qty: 1000, price: null }],
    ['Rice 5 kg 68.95', { ...each, name: 'Rice 5 kg', qty: 1000, price: 6895 }],
    ['Tomatoes 1.5 kg x 6', { unit: 'kg', guess: false, name: 'Tomatoes', qty: 1500, price: 600 }],
    ['حليب ٢ x ١١٫٥٠', { ...each, name: 'حليب', qty: 2000, price: 1150 }],
    ['7up', { ...each, name: '7up', qty: 1000, price: null }],
    ['0x milk', { ...each, name: '0x milk', qty: 1000, price: null }],
    ['42', { ...each, name: '42', qty: 1000, price: null }],
  ])('reads %s', (line, expected) => expect(parseLine(line)).toEqual(expected))
  it('ignores blank lines', () => expect(parseLine('   ')).toBeNull())
  it('stays quick on hostile input', () => {
    const start = performance.now()
    parseLine('x '.repeat(50_000))
    expect(performance.now() - start).toBeLessThan(100)
  })
})

it.each([
  ['Ice cream', 'frozen'], ['Fresh cream', 'dairy'], ['Tomatoes', 'produce'], ['Strawberries', 'produce'],
  ['Olive oil', 'pantry'], ['Toothpaste', 'personal'], ['حليب طازج', 'dairy'], ['الخبز', 'bakery'], ['Gadget', 'other'],
])('puts %s in %s', (name, category) => expect(guessCategory(name)).toBe(category))

describe('budget', () => {
  it('follows the 90% and 100% limits', () => {
    expect(budgetStatus(8999, 10000)).toBe('within')
    expect(budgetStatus(9000, 10000)).toBe('close')
    expect(budgetStatus(10000, 10000)).toBe('close')
    expect(budgetStatus(10001, 10000)).toBe('over')
  })
  it('warns only at the moment the limit is passed', () => {
    expect(crossesBudget(90, 110, 100)).toBe(true)
    expect(crossesBudget(110, 120, 100)).toBe(false)
    expect(crossesBudget(0, 120, null)).toBe(false)
  })
})

describe('lists', () => {
  const setup = () => createList(emptyState('en'), { id: 'a', name: 'Week', budget: 10000 }, 1)
  const add = (state: State, line: string, now = 1) => addItems(state, 'a', [toItem(state, parseLine(line)!, now)])
  const items = (state: State) => state.lists.find((l) => l.id === 'a')!.items

  it('counts priced items and reports the ones with no price', () => {
    const state = add(add(setup(), 'Milk 2 x 11.50'), 'Bread')
    expect(totals(state.lists[0]!)).toMatchObject({ planned: 2300, count: 2, unpriced: 1 })
  })
  it('does not count items that are left out', () => {
    let state = add(setup(), 'Milk 10')
    state = saveItem(state, 'a', { ...items(state)[0]!, left: true })
    expect(totals(state.lists[0]!)).toMatchObject({ planned: 0, count: 0 })
  })
  it('adds to the quantity of the same product', () => {
    const state = add(add(setup(), 'Milk 10'), 'milk 12')
    expect(items(state)).toHaveLength(1)
    expect(items(state)[0]).toMatchObject({ qty: 2000, price: 1200 })
  })
  it('remembers the last price with its date', () => {
    let state = add(setup(), 'Milk 10', 5)
    state = createList(state, { id: 'b', name: 'Next', budget: null }, 9)
    expect(toItem(state, parseLine('milk')!, 9)).toMatchObject({ price: 1000, priceDate: 5, category: 'dairy' })
  })
  it('keeps a remembered price when the product is added without one', () => {
    let state = add(setup(), 'Milk 10')
    state = saveItem(state, 'a', { ...items(state)[0]!, price: null })
    expect(state.known.milk?.price).toBe(1000)
  })
  it('copies a list unchecked, with the latest price', () => {
    let state = add(setup(), 'Milk 10')
    state = saveItem(state, 'a', { ...items(state)[0]!, checked: true, price: 1300 })
    state = createList(state, { id: 'b', name: 'Next', budget: null, copyFrom: 'a' }, 9)
    expect(state.lists[0]!.items[0]).toMatchObject({ checked: false, price: 1300 })
    expect(state.lists[0]!.items[0]!.id).not.toBe(items(state)[0]!.id)
  })
  it('fixes the planned total when shopping first starts', () => {
    let state = startShopping(add(setup(), 'Milk 10'), 'a', 2)
    state = startShopping(saveItem(state, 'a', { ...items(state)[0]!, price: 2000 }), 'a', 3)
    expect(state.lists[0]).toMatchObject({ plannedTotal: 1000, startedAt: 2 })
  })
  it('is safe with names that match built-in object keys', () => {
    for (const name of ['constructor', '__proto__', 'toString']) {
      const state = add(setup(), name)
      expect(items(state)[0]).toMatchObject({ name, price: null, category: 'other' })
    }
  })
  it('rejects a damaged file', () => {
    expect(State.safeParse({ version: 1, lists: 'no' }).success).toBe(false)
    expect(State.safeParse(JSON.parse(JSON.stringify(add(setup(), 'Milk 10')))).success).toBe(true)
  })
})
