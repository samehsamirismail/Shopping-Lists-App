import { Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'wouter'
import { BudgetHeader, Row } from '../components/list'
import { QuickAdd } from '../components/quick-add'
import { EditListSheet, ItemSheet } from '../components/sheets'
import { Snackbar, TopBar } from '../components/ui'
import { patchList, saveItem, startShopping } from '../core/lists'
import type { List } from '../core/schema'
import { byCategory, totals } from '../core/totals'
import { useText } from '../i18n'
import { update } from '../store'

function BudgetLine({ list }: { list: List }) {
  const t = useText()
  const { planned, unpriced } = totals(list)
  if (list.budget === null) return null
  const over = planned > list.budget
  return (
    <div className={over ? 'budget-line over' : 'budget-line'}>
      {over ? (
        <span>{t.lineOver(planned - list.budget)}</span>
      ) : unpriced > 0 ? (
        <span>{t.lineIncomplete}</span>
      ) : (
        <>
          <span>{t.lineEnds}</span>
          <span>{t.left(list.budget - planned)}</span>
        </>
      )}
    </div>
  )
}

export function Plan({ list }: { list: List }) {
  const t = useText()
  const [, go] = useLocation()
  const [editing, setEditing] = useState<string | null>(null)
  const [listSheet, setListSheet] = useState<'list' | 'budget' | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const active = list.items.filter((i) => !i.left)
  const left = list.items.filter((i) => i.left)
  const item = list.items.find((i) => i.id === editing)

  useEffect(() => {
    if (fresh) document.getElementById(`item-${fresh}`)?.scrollIntoView({ block: 'nearest' })
  }, [fresh])

  return (
    <div className="page wide">
      <header>
        <TopBar title={list.name} back="/lists">
          <button type="button" className="icon-button" aria-label={t.editList} onClick={() => setListSheet('list')}><Pencil aria-hidden /></button>
        </TopBar>
        <BudgetHeader list={list} onBudget={() => setListSheet('budget')} />
      </header>
      <main>
        {list.items.length === 0 && (
          <div className="empty">
            <h2>{t.listEmpty}</h2>
            <p>{t.listEmptyHelp}</p>
          </div>
        )}
        {byCategory(active).map((g) => (
          <section key={g.category}>
            <h2 className="group">{t.categories[g.category]}</h2>
            <ul className="rows">
              {g.items.map((i) => <Row key={i.id} item={i} fresh={i.id === fresh} onOpen={() => setEditing(i.id)} />)}
            </ul>
          </section>
        ))}
        {list.items.length > 0 && <BudgetLine list={list} />}
        {left.length > 0 && (
          <section>
            <h2 className="group">{t.leftOut} <span className="caption">{t.leftOutHelp}</span></h2>
            <ul className="rows">
              {left.map((i) => (
                <Row
                  key={i.id}
                  item={i}
                  fresh={i.id === fresh}
                  onOpen={() => setEditing(i.id)}
                  action={
                    <button type="button" className="text-button" onClick={() => update((s) => saveItem(s, list.id, { ...i, left: false }))}>
                      {t.putBack}
                    </button>
                  }
                />
              ))}
            </ul>
          </section>
        )}
      </main>
      <div className="bottom">
        <Snackbar />
        <QuickAdd list={list} autoFocus={list.items.length === 0} onAdded={(i) => setFresh(i.id)} />
        {active.length > 0 && (
          <button
            type="button"
            className="button start"
            onClick={() => {
              update((s) => startShopping(s, list.id, Date.now()))
              go(`/list/${list.id}/shop`)
            }}
          >
            {list.startedAt === null ? t.startShopping : t.continueShopping}
          </button>
        )}
      </div>
      {item && <ItemSheet key={item.id} list={list} item={item} onClose={() => setEditing(null)} />}
      {listSheet && <EditListSheet list={list} focusBudget={listSheet === 'budget'} onClose={() => setListSheet(null)} />}
    </div>
  )
}

export const reopen = (id: string) => update((s) => patchList(s, id, (l) => ({ ...l, finishedAt: null })))
