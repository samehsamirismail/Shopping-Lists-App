import { z } from 'zod'
import { MAX_AMOUNT, MAX_QTY } from './money'

z.config({ jitless: true }) // The Content-Security-Policy does not allow eval.

export const CATEGORIES = [
  'produce', 'meat', 'dairy', 'bakery', 'grains', 'pantry', 'frozen',
  'drinks', 'snacks', 'household', 'personal', 'baby', 'other',
] as const

const amount = z.number().int().min(0).max(MAX_AMOUNT)
const time = z.number().int().min(0)
const name = z.string().trim().min(1).max(120)
const id = z.string().min(1).max(64)

const Item = z.object({
  id,
  name,
  category: z.enum(CATEGORIES),
  unit: z.enum(['each', 'kg']),
  qty: z.number().int().min(1).max(MAX_QTY),
  price: amount.nullable(),
  /** The user marked the price as a guess. */
  guess: z.boolean(),
  priceDate: time.nullable(),
  /** Left out: kept below the budget line and not counted. */
  left: z.boolean(),
  checked: z.boolean(),
})

const List = z.object({
  id,
  name,
  budget: amount.nullable(),
  createdAt: time,
  startedAt: time.nullable(),
  plannedTotal: z.number().int().min(0).nullable(),
  finishedAt: time.nullable(),
  items: z.array(Item).max(500),
})

const Known = Item.pick({ name: true, category: true, unit: true, price: true, guess: true, priceDate: true })

export const State = z.object({
  version: z.literal(1),
  settings: z.object({ language: z.enum(['en', 'ar']), defaultBudget: amount.nullable() }),
  lists: z.array(List).max(1000),
  /** The last details used for each product name. */
  known: z.record(z.string(), Known),
})

export type Item = z.infer<typeof Item>
export type List = z.infer<typeof List>
export type Known = z.infer<typeof Known>
export type State = z.infer<typeof State>
export type Category = (typeof CATEGORIES)[number]
export type Language = State['settings']['language']
