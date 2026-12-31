import { lineTotal } from './money'
import { CATEGORIES, type Item, type List } from './schema'

export type Status = 'within' | 'close' | 'over'

const sum = (items: Item[]) =>
  items.reduce((total, i) => total + (i.price === null ? 0 : lineTotal(i.price, i.qty)), 0)

export function budgetStatus(total: number, budget: number): Status {
  if (total > budget) return 'over'
  return total * 10 >= budget * 9 && total > 0 ? 'close' : 'within'
}

export function totals(list: List) {
  const active = list.items.filter((i) => !i.left)
  const cart = active.filter((i) => i.checked)
  return {
    planned: sum(active),
    cart: sum(cart),
    count: active.length,
    checked: cart.length,
    unpriced: active.filter((i) => i.price === null).length,
    unpricedInCart: cart.filter((i) => i.price === null).length,
  }
}

export function byCategory(items: Item[]) {
  return CATEGORIES.map((category) => ({ category, items: items.filter((i) => i.category === category) })).filter(
    (group) => group.items.length > 0,
  )
}

/** True when a change moves the list from within its budget to over it. */
export const crossesBudget = (before: number, after: number, budget: number | null) =>
  budget !== null && before <= budget && after > budget
