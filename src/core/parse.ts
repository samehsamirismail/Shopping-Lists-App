import { MAX_QTY, parseAmount, parseQty, westernDigits } from './money'

export interface Parsed {
  name: string
  qty: number
  unit: 'each' | 'kg'
  price: number | null
  guess: boolean
}

const NUM = String.raw`(\d+(?:[.,]\d+)?)`
const PRICE = String.raw`(~?)\s*${NUM}(?:\s*(?:sar|sr|ر\.س|ريال))?`
const TIMES = String.raw`\s*[x×*@]\s*`

const WEIGHT = new RegExp(String.raw`^(.*\S)\s+${NUM}\s*(?:kg|كجم|كيلو)${TIMES}${PRICE}$`, 'i')
const COUNT_AND_PRICE = new RegExp(String.raw`^(.*\S)\s+(\d{1,3})${TIMES}${PRICE}$`, 'i')
const LEADING_COUNT = new RegExp(String.raw`^(\d{1,3})${TIMES}(\D.*)$`, 'i')
const TRAILING_COUNT = /^(.*\S)\s+[x×]\s*(\d{1,3})$/i
const TRAILING_PRICE = new RegExp(String.raw`^(.*\S)\s+${PRICE}$`, 'i')

/**
 * Reads one typed line: "Milk 11.50", "Milk 2 x 11.50", "2x milk", "Tomatoes 1.5 kg x 6".
 * A "~" before the price marks it as a guess. A size such as "Rice 5 kg" stays in the name.
 */
export function parseLine(line: string): Parsed | null {
  let text = westernDigits(line).replace(/\s+/g, ' ').trim().slice(0, 120).trim()
  if (!text) return null

  const plain: Parsed = { name: text, qty: 1000, unit: 'each', price: null, guess: false }

  const weight = WEIGHT.exec(text)
  if (weight) {
    const qty = parseQty(weight[2]!, 'kg')
    const price = parseAmount(weight[4]!)
    return qty !== null && price !== null
      ? { name: weight[1]!, qty, unit: 'kg', price, guess: weight[3] === '~' }
      : plain
  }

  const both = COUNT_AND_PRICE.exec(text)
  if (both) {
    const qty = Number(both[2]) * 1000
    const price = parseAmount(both[4]!)
    return qty > 0 && price !== null
      ? { name: both[1]!, qty, unit: 'each', price, guess: both[3] === '~' }
      : plain
  }

  let qty = 1000
  const lead = LEADING_COUNT.exec(text)
  const trail = lead ? null : TRAILING_COUNT.exec(text)
  if (lead) {
    qty = Number(lead[1]) * 1000
    text = lead[2]!
  } else if (trail) {
    qty = Number(trail[2]) * 1000
    text = trail[1]!
  }
  if (qty <= 0 || qty > MAX_QTY) return plain

  const priced = TRAILING_PRICE.exec(text)
  const price = priced ? parseAmount(priced[3]!) : null
  return priced && price !== null
    ? { name: priced[1]!, qty, unit: 'each', price, guess: priced[2] === '~' }
    : { ...plain, name: text, qty }
}
