import { Minus, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useLocation } from 'wouter'
import { createList, newId, patchList, removeItem, saveItem } from '../core/lists'
import { MAX_QTY, formatAmount, formatQty, lineTotal, parseQty } from '../core/money'
import { CATEGORIES, type Category, type Item, type List } from '../core/schema'
import { crossesBudget, totals } from '../core/totals'
import { formatDate, texts, useText } from '../i18n'
import { getData, update, updateWithUndo, useStore } from '../store'
import { Choice, Field, Sheet, useAmount } from './ui'

function weekStart(): number {
  const day = new Date()
  day.setHours(0, 0, 0, 0)
  day.setDate(day.getDate() - day.getDay()) // Weeks start on Sunday (PRD D-7).
  return day.getTime()
}

export function NewListSheet({ copyFrom, onClose }: { copyFrom?: string; onClose: () => void }) {
  const t = useText()
  const [, go] = useLocation()
  const { settings, lists } = useStore().data
  const [name, setName] = useState(() => t.weekOf(formatDate(weekStart(), settings.language)))
  const [nameError, setNameError] = useState<string | null>(null)
  const [source, setSource] = useState(copyFrom ?? '')
  const budget = useAmount(lists.find((l) => l.id === copyFrom)?.budget ?? settings.defaultBudget)

  function submit(e: FormEvent) {
    e.preventDefault()
    const amountOk = budget.check()
    setNameError(name.trim() ? null : t.nameNeeded)
    if (!amountOk || !name.trim()) return
    const id = newId()
    update((s) => createList(s, { id, name: name.trim(), budget: budget.value, copyFrom: source || undefined }, Date.now()))
    void navigator.storage?.persist?.()
    onClose()
    go(`/list/${id}`)
  }

  return (
    <Sheet title={t.newList} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field label={t.listName} value={name} maxLength={120} error={nameError} onChange={(v) => { setName(v); setNameError(null) }} />
        <Field label={t.budgetOptional} {...budget.field} onChange={budget.set} />
        {lists.length > 0 && (
          <div className="field">
            <label htmlFor="source">{t.startFrom}</label>
            <select id="source" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="">{t.emptyList}</option>
              {lists.slice(0, 20).map((l) => <option key={l.id} value={l.id}>{t.copyOf(l.name)}</option>)}
            </select>
          </div>
        )}
        <button className="button">{t.createList}</button>
      </form>
    </Sheet>
  )
}

export function EditListSheet({ list, focusBudget, onClose }: { list: List; focusBudget?: boolean; onClose: () => void }) {
  const t = useText()
  const [, go] = useLocation()
  const [name, setName] = useState(list.name)
  const [nameError, setNameError] = useState<string | null>(null)
  const budget = useAmount(list.budget)

  function submit(e: FormEvent) {
    e.preventDefault()
    const amountOk = budget.check()
    setNameError(name.trim() ? null : t.nameNeeded)
    if (!amountOk || !name.trim()) return
    update((s) => patchList(s, list.id, (l) => ({ ...l, name: name.trim(), budget: budget.value })))
    onClose()
  }

  return (
    <Sheet title={t.editList} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field label={t.listName} value={name} maxLength={120} error={nameError} onChange={(v) => { setName(v); setNameError(null) }} />
        <Field label={t.budgetOptional} {...budget.field} autoFocus={focusBudget} onChange={budget.set} />
        <button className="button">{t.saveList}</button>
        <button
          type="button"
          className="text-button danger"
          onClick={() => {
            onClose()
            go('/lists')
            updateWithUndo(list.id, (s) => ({ ...s, lists: s.lists.filter((l) => l.id !== list.id) }), t.listDeleted(list.name))
          }}
        >
          <Trash2 size={20} aria-hidden /> {t.deleteList}
        </button>
      </form>
    </Sheet>
  )
}

export function ItemSheet({ list, item, onClose }: { list: List; item: Item; onClose: () => void }) {
  const t = useText()
  const [name, setName] = useState(item.name)
  const [nameError, setNameError] = useState<string | null>(null)
  const [category, setCategory] = useState<Category>(item.category)
  const [unit, setUnit] = useState(item.unit)
  const [qtyText, setQtyText] = useState(formatQty(item.qty))
  const [qtyError, setQtyError] = useState<string | null>(null)
  const [guess, setGuess] = useState(item.guess)
  const price = useAmount(item.price)
  const qty = parseQty(qtyText, unit)

  const badQty = unit === 'kg' ? t.weightError : t.qtyError
  const step = unit === 'kg' ? 250 : 1000
  const move = (by: number) => {
    const next = Math.min(Math.max((qty ?? step) + by, step), MAX_QTY)
    setQtyText(formatQty(next))
    setQtyError(null)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const amountOk = price.check()
    setNameError(name.trim() ? null : t.nameNeeded)
    setQtyError(qty === null ? badQty : null)
    if (!amountOk || !name.trim() || qty === null) return

    const changed = price.value !== item.price || guess !== item.guess || unit !== item.unit
    const next: Item = {
      ...item,
      name: name.trim(),
      category,
      unit,
      qty,
      price: price.value,
      guess: price.value !== null && guess,
      priceDate: price.value === null ? null : changed ? Date.now() : item.priceDate,
    }
    const before = totals(list).planned
    const change = (s: ReturnType<typeof getData>) => saveItem(s, list.id, next)
    const after = totals(change(getData()).lists.find((l) => l.id === list.id)!).planned
    if (list.budget !== null && crossesBudget(before, after, list.budget)) {
      updateWithUndo(list.id, change, t.savedOver(after - list.budget))
    } else {
      update(change)
    }
    onClose()
  }

  return (
    <Sheet title={t.editItem} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field label={unit === 'kg' ? t.priceKg : t.priceEach} {...price.field} autoFocus onChange={(v) => { price.set(v); setGuess(false) }} />
        <label className="switch">
          <input type="checkbox" checked={guess} onChange={(e) => setGuess(e.target.checked)} />
          <span>{t.priceIsGuess}</span>
        </label>
        <div className="qty">
          <button type="button" className="icon-button outlined" aria-label={t.less} disabled={qty !== null && qty <= step} onClick={() => move(-step)}><Minus aria-hidden /></button>
          <Field label={unit === 'kg' ? t.quantityKg : t.quantity} value={qtyText} numeric error={qtyError} onChange={(v) => { setQtyText(v); setQtyError(null) }} />
          <button type="button" className="icon-button outlined" aria-label={t.more} onClick={() => move(step)}><Plus aria-hidden /></button>
        </div>
        <Choice
          label={t.soldBy}
          value={unit}
          options={[{ value: 'each', label: t.byItem }, { value: 'kg', label: t.byKg }]}
          onChange={(u) => {
            setUnit(u)
            setQtyError(null)
            if (u === 'each' && qty !== null) setQtyText(formatQty(Math.max(1000, Math.round(qty / 1000) * 1000)))
          }}
        />
        <Field label={t.itemName} value={name} maxLength={120} error={nameError} onChange={(v) => { setName(v); setNameError(null) }} />
        <div className="field">
          <label htmlFor="category">{t.category}</label>
          <select id="category" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t.categories[c]}</option>)}
          </select>
        </div>
        {price.value !== null && qty !== null && (
          <p className="item-total" aria-live="polite">{t.itemTotal} <b>{formatAmount(lineTotal(price.value, qty))}</b></p>
        )}
        <button className="button">{t.saveItem}</button>
        <div className="pair">
          {!item.left && !item.checked && (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                updateWithUndo(list.id, (s) => saveItem(s, list.id, { ...item, left: true }), t.movedOut(item.name))
                onClose()
              }}
            >
              {t.leaveOut}
            </button>
          )}
          <button
            type="button"
            className="text-button danger"
            onClick={() => {
              updateWithUndo(list.id, (s) => removeItem(s, list.id, item.id), t.removed(item.name))
              onClose()
            }}
          >
            <Trash2 size={20} aria-hidden /> {t.removeItem}
          </button>
        </div>
      </form>
    </Sheet>
  )
}

export function LanguageChoice() {
  const { language } = useStore().data.settings
  return (
    <Choice
      label={texts[language].language}
      value={language}
      options={[{ value: 'en', label: 'English', lang: 'en' }, { value: 'ar', label: 'العربية', lang: 'ar' }]}
      onChange={(next) => update((s) => ({ ...s, settings: { ...s.settings, language: next } }))}
    />
  )
}

