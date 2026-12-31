import { ArrowUp, Check, CircleAlert, Clock } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatAmount, formatQty, lineTotal } from '../core/money'
import type { Item, List } from '../core/schema'
import { budgetStatus, totals, type Status } from '../core/totals'
import { formatDate, useText } from '../i18n'
import { useStore } from '../store'

const OLD_PRICE = 60 * 24 * 60 * 60 * 1000

export function StatusLabel({ status }: { status: Status }) {
  const t = useText()
  const Icon = status === 'within' ? Check : status === 'close' ? CircleAlert : ArrowUp
  return (
    <span className={`status ${status}`}>
      <Icon size={16} aria-hidden /> {t.status[status]}
    </span>
  )
}

export function BudgetHeader({ list, shopping, onBudget }: { list: List; shopping?: boolean; onBudget?: () => void }) {
  const t = useText()
  const sums = totals(list)
  const total = shopping ? sums.cart : sums.planned
  const unpriced = shopping ? sums.unpricedInCart : sums.unpriced

  if (list.budget === null) {
    return (
      <section className="budget" aria-label={t.budget}>
        <div className="budget-top">
          <span className="caption">{shopping ? t.inCartSoFar : t.totalSoFar}</span>
          {unpriced > 0 && <span className="status close"><CircleAlert size={16} aria-hidden /> {t.needPrice(unpriced)}</span>}
        </div>
        <p className="amount">{t.money(total)}</p>
        {onBudget && <button type="button" className="text-button" onClick={onBudget}>{t.setBudget}</button>}
      </section>
    )
  }

  const status = budgetStatus(total, list.budget)
  const over = status === 'over'
  const label = over ? t.overBy : unpriced > 0 ? t.leftUnpriced : shopping ? t.leftAfterCart : t.leftToSpend
  const share = over ? 100 : list.budget === 0 ? 0 : (total / list.budget) * 100
  return (
    <section className={`budget ${status}`} aria-label={t.budget}>
      <div className="budget-top">
        <span className="caption">{label}</span>
        {unpriced > 0 && !over ? (
          <span className="status close"><CircleAlert size={16} aria-hidden /> {t.needPrice(unpriced)}</span>
        ) : (
          <StatusLabel status={status} />
        )}
      </div>
      <p className="amount">{t.money(Math.abs(list.budget - total))}</p>
      <div className="bar" aria-hidden>
        <div style={{ width: `${share}%` }} />
      </div>
      <div className="budget-sums">
        <span>{shopping ? t.inCart : t.listTotal} <b>{formatAmount(total)}</b></span>
        {onBudget ? (
          <button type="button" onClick={onBudget}>{t.budget} <b>{formatAmount(list.budget)}</b></button>
        ) : (
          <span>{t.budget} <b>{formatAmount(list.budget)}</b></span>
        )}
      </div>
      {over && unpriced > 0 && <p className="caption">{t.needPrice(unpriced)}</p>}
    </section>
  )
}

export function PriceTag({ item, onEdit }: { item: Item; onEdit?: () => void }) {
  const t = useText()
  if (item.price === null) {
    return onEdit ? (
      <button type="button" className="text-button" onClick={onEdit} aria-label={t.addPriceOf(item.name)}>{t.addPrice}</button>
    ) : null
  }
  const amount = formatAmount(lineTotal(item.price, item.qty))
  const tag = <span className={item.guess ? 'tag guess' : 'tag'}>{amount}</span>
  return onEdit ? (
    <button type="button" className="tag-button" onClick={onEdit} aria-label={t.editPriceOf(item.name, amount)}>{tag}</button>
  ) : (
    tag
  )
}

function Caption({ item }: { item: Item }) {
  const t = useText()
  const { language } = useStore().data.settings
  const qty = formatQty(item.qty)
  if (item.price === null) {
    return <span className="caption">{item.qty !== 1000 && `${t.qtyOnly(qty, item.unit === 'kg')} · `}{t.needsPrice}</span>
  }
  const price = formatAmount(item.price)
  const parts = [
    item.unit === 'kg' ? t.qtyKg(qty, price) : item.qty !== 1000 && t.qtyEach(qty, price),
    item.priceDate !== null && (item.guess ? t.yourGuess : t.yourPrice)(formatDate(item.priceDate, language)),
  ].filter(Boolean)
  return (
    <span className="caption">
      {parts.join(' · ')}
      {item.priceDate !== null && Date.now() - item.priceDate > OLD_PRICE && (
        <span className="old"> <Clock size={14} aria-hidden /> {t.mayBeOld}</span>
      )}
    </span>
  )
}

const Words = ({ item }: { item: Item }) => (
  <span className="words">
    <span className="name" dir="auto">{item.name}</span>
    <Caption item={item} />
  </span>
)

export function Row({ item, onOpen, action, fresh }: { item: Item; onOpen?: () => void; action?: ReactNode; fresh?: boolean }) {
  return (
    <li className={fresh ? 'row fresh' : 'row'} id={`item-${item.id}`}>
      {onOpen ? (
        <button type="button" className="row-main" onClick={onOpen}><Words item={item} /></button>
      ) : (
        <div className="row-main"><Words item={item} /></div>
      )}
      <PriceTag item={item} onEdit={onOpen} />
      {action}
    </li>
  )
}

export function ShoppingRow({ item, onToggle, onEdit }: { item: Item; onToggle: () => void; onEdit: () => void }) {
  return (
    <li className={item.checked ? 'row shopping checked' : 'row shopping'}>
      <label className="row-main">
        <input type="checkbox" checked={item.checked} onChange={onToggle} />
        <span className="box" aria-hidden><Check size={20} strokeWidth={3} /></span>
        <Words item={item} />
      </label>
      <PriceTag item={item} onEdit={onEdit} />
    </li>
  )
}
