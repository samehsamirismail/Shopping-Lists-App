import { guessCategory } from './categories'
import type { Parsed } from './parse'
import type { Item, Known, List, State } from './schema'
import { totals } from './totals'

export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')

export const emptyState = (language: State['settings']['language']): State => ({
  version: 1,
  settings: { language, defaultBudget: null },
  lists: [],
  known: {},
})

export const keyOf = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ')

const lookup = (state: State, name: string): Known | undefined =>
  Object.hasOwn(state.known, keyOf(name)) ? state.known[keyOf(name)] : undefined

function remember(state: State, items: Item[]): State {
  const known = { ...state.known }
  for (const { name, category, unit, price, guess, priceDate } of items) {
    const old = lookup(state, name)
    known[keyOf(name)] =
      price === null && old
        ? { ...old, category }
        : { name, category, unit, price, guess, priceDate }
  }
  return { ...state, known }
}

export const patchList = (state: State, id: string, change: (list: List) => List): State => ({
  ...state,
  lists: state.lists.map((l) => (l.id === id ? change(l) : l)),
})

/** Fills in what we already know about a product. */
export function toItem(state: State, parsed: Parsed, now: number): Item {
  const old = lookup(state, parsed.name)
  const reuse = parsed.price === null && old !== undefined && old.price !== null
  return {
    id: newId(),
    name: parsed.name,
    category: old?.category ?? guessCategory(parsed.name),
    unit: reuse ? old.unit : parsed.unit,
    qty: parsed.qty,
    price: reuse ? old.price : parsed.price,
    guess: reuse ? old.guess : parsed.guess,
    priceDate: reuse ? old.priceDate : parsed.price === null ? null : now,
    left: false,
    checked: false,
  }
}

/** Adds items. An unchecked item with the same name gets a larger quantity instead. */
export function addItems(state: State, listId: string, added: Item[]): State {
  const next = patchList(state, listId, (list) => {
    const items = [...list.items]
    for (const item of added) {
      const at = items.findIndex(
        (i) => !i.checked && i.left === item.left && i.unit === item.unit && keyOf(i.name) === keyOf(item.name),
      )
      const same = items[at]
      if (same) {
        const priced = item.price === null ? same : { ...same, price: item.price, guess: item.guess, priceDate: item.priceDate }
        items[at] = { ...priced, qty: Math.min(same.qty + item.qty, 999_000) }
      } else if (items.length < 500) {
        items.push(item)
      }
    }
    return { ...list, items }
  })
  return remember(next, added)
}

export const saveItem = (state: State, listId: string, item: Item): State =>
  remember(
    patchList(state, listId, (l) => ({ ...l, items: l.items.map((i) => (i.id === item.id ? item : i)) })),
    [item],
  )

export const removeItem = (state: State, listId: string, itemId: string): State =>
  patchList(state, listId, (l) => ({ ...l, items: l.items.filter((i) => i.id !== itemId) }))

export function createList(
  state: State,
  input: { id: string; name: string; budget: number | null; copyFrom?: string },
  now: number,
): State {
  const source = state.lists.find((l) => l.id === input.copyFrom)
  const items = (source?.items ?? []).map((i): Item => {
    const old = lookup(state, i.name)
    const latest = old && old.price !== null && old.unit === i.unit ? old : i
    return { ...i, id: newId(), checked: false, price: latest.price, guess: latest.guess, priceDate: latest.priceDate }
  })
  const list: List = {
    id: input.id,
    name: input.name,
    budget: input.budget,
    createdAt: now,
    startedAt: null,
    plannedTotal: null,
    finishedAt: null,
    items,
  }
  return { ...state, lists: [list, ...state.lists] }
}

/** Keeps the planned total from the moment shopping first starts. */
export const startShopping = (state: State, id: string, now: number): State =>
  patchList(state, id, (l) =>
    l.startedAt === null ? { ...l, startedAt: now, plannedTotal: totals(l).planned } : l,
  )
