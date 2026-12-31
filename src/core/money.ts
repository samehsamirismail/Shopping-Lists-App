/** Money is a whole number of halalas. Quantity is a whole number of thousandths. */

const ARABIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g

/** Turns Arabic-Indic digits and separators into Western ones. */
export function westernDigits(text: string): string {
  return text
    .replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) & 0xf))
    .replace(/\u066B/g, '.')
    .replace(/\u066C/g, ',')
}

/** Reads a typed number. Returns thousandths, or null if it is not a plain number. */
function parseMilli(text: string, decimals: number): number | null {
  const clean = westernDigits(text)
    .trim()
    .replace(/,(?=\d{3}(\D|$))/g, '')
    .replace(',', '.')
  const match = /^(\d{0,9})(?:\.(\d*))?$/.exec(clean)
  if (!match || !/\d/.test(clean)) return null
  const fraction = match[2] ?? ''
  if (fraction.length > decimals) return null
  return Number(match[1] || 0) * 1000 + Number(fraction.padEnd(3, '0'))
}

export const MAX_AMOUNT = 10_000_000 // SAR 100,000
export const MAX_QTY = 999_000

export function parseAmount(text: string): number | null {
  const milli = parseMilli(text, 2)
  return milli === null || milli / 10 > MAX_AMOUNT ? null : milli / 10
}

export function parseQty(text: string, unit: 'each' | 'kg'): number | null {
  const milli = parseMilli(text, unit === 'kg' ? 3 : 0)
  return milli === null || milli <= 0 || milli > MAX_QTY ? null : milli
}

export const lineTotal = (price: number, qty: number) => Math.floor((price * qty + 500) / 1000)

export const formatAmount = (halalas: number) =>
  (halalas / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatQty = (qty: number) => String(qty / 1000)
