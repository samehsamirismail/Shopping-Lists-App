import { useEffect, useState } from 'react'
import { useLocation } from 'wouter'
import { BudgetHeader, Row, ShoppingRow } from '../components/list'
import { ItemSheet, NewListSheet } from '../components/sheets'
import { Notice, Sheet, Snackbar, TopBar } from '../components/ui'
import { patchList } from '../core/lists'
import { formatAmount } from '../core/money'
import type { List } from '../core/schema'
import { budgetStatus, byCategory, totals } from '../core/totals'
import { useText } from '../i18n'
import { getData, update } from '../store'
import { StatusLabel } from '../components/list'
import { reopen } from './list'

/** Keeps the screen on while shopping, where the browser supports it. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let ended = false
    const request = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (ended) void next.release()
        else lock = next
      } catch {
        /* low battery or not allowed */
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      ended = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])
}

export function Shop({ list }: { list: List }) {
  const t = useText()
  const [, go] = useLocation()
  const [editing, setEditing] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  useWakeLock()
  const active = list.items.filter((i) => !i.left)
  const sums = totals(list)
  const unchecked = sums.count - sums.checked
  const item = list.items.find((i) => i.id === editing)

  function toggle(id: string) {
    update((s) => patchList(s, list.id, (l) => ({ ...l, items: l.items.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)) })))
    const cart = totals(getData().lists.find((l) => l.id === list.id)!).cart
    const passed = list.budget !== null && sums.cart <= list.budget && cart > list.budget
    navigator.vibrate?.(passed ? 80 : 15)
  }

  function finish() {
    update((s) => patchList(s, list.id, (l) => ({ ...l, finishedAt: Date.now() })))
    go(`/list/${list.id}/done`)
  }

  return (
    <div className="page">
      <header>
        <TopBar title={list.name} back={`/list/${list.id}`} />
        <BudgetHeader list={list} shopping />
      </header>
      <main>
        {unchecked === 0 && sums.count > 0 && <Notice>{t.allChecked}</Notice>}
        {byCategory(active).map((g) => (
          <section key={g.category}>
            <h2 className="group">
              {t.categories[g.category]}{' '}
              <span className="caption">{t.progress(g.items.filter((i) => i.checked).length, g.items.length)}</span>
            </h2>
            <ul className="rows">
              {g.items.map((i) => <ShoppingRow key={i.id} item={i} onToggle={() => toggle(i.id)} onEdit={() => setEditing(i.id)} />)}
            </ul>
          </section>
        ))}
      </main>
      <div className="bottom">
        <Snackbar />
        <button type="button" className="button" onClick={() => (unchecked > 0 ? setAsking(true) : finish())}>{t.finishShopping}</button>
      </div>
      <span className="hidden" role="status">
        {list.budget === null ? t.money(sums.cart) : `${sums.cart > list.budget ? t.overBy : t.leftAfterCart} ${t.money(Math.abs(list.budget - sums.cart))}`}
      </span>
      {item && <ItemSheet key={item.id} list={list} item={item} onClose={() => setEditing(null)} />}
      {asking && (
        <Sheet title={t.notChecked(unchecked)} onClose={() => setAsking(false)}>
          <div className="stack">
            <button type="button" className="button" onClick={finish}>{t.finishAnyway}</button>
            <button type="button" className="button outlined" onClick={() => setAsking(false)}>{t.keepShopping}</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

export function Done({ list }: { list: List }) {
  const t = useText()
  const [, go] = useLocation()
  const [copying, setCopying] = useState(false)
  const sums = totals(list)
  const bought = list.items.filter((i) => i.checked && !i.left)
  const missed = list.items.filter((i) => !i.checked && !i.left)
  const gap = list.budget === null ? null : list.budget - sums.cart
  return (
    <div className="page">
      <header><TopBar title={list.name} back="/lists" /></header>
      <main>
        <section className="summary">
          <h2>{t.youSpent(sums.cart)}</h2>
          {sums.unpricedInCart > 0 && <Notice kind="warning">{t.spentIncomplete(sums.unpricedInCart)}</Notice>}
          {gap !== null && list.budget !== null && (gap < 0 || sums.unpricedInCart === 0) && (
            <>
              <StatusLabel status={budgetStatus(sums.cart, list.budget)} />
              <p>{gap === 0 ? t.exactly : gap > 0 ? t.under(gap) : t.over(-gap)}</p>
            </>
          )}
          <dl>
            {list.budget !== null && <div><dt>{t.budget}</dt><dd>{formatAmount(list.budget)}</dd></div>}
            {list.plannedTotal !== null && <div><dt>{t.planned}</dt><dd>{formatAmount(list.plannedTotal)}</dd></div>}
            <div><dt>{t.actual}</dt><dd>{formatAmount(sums.cart)}</dd></div>
          </dl>
        </section>
        {missed.length > 0 && (
          <section>
            <h2 className="group">{t.notBought}</h2>
            <ul className="rows">{missed.map((i) => <Row key={i.id} item={i} />)}</ul>
          </section>
        )}
        {bought.length > 0 && (
          <section>
            <h2 className="group">{t.bought}</h2>
            <ul className="rows">{bought.map((i) => <Row key={i.id} item={i} />)}</ul>
          </section>
        )}
      </main>
      <div className="bottom">
        <Snackbar />
        <button type="button" className="button" onClick={() => setCopying(true)}>{t.nextWeek}</button>
        <button
          type="button"
          className="text-button"
          onClick={() => {
            reopen(list.id)
            go(`/list/${list.id}`)
          }}
        >
          {t.reopen}
        </button>
      </div>
      {copying && <NewListSheet copyFrom={list.id} onClose={() => setCopying(false)} />}
    </div>
  )
}
