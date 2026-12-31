import { Settings } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'wouter'
import { StatusLabel } from '../components/list'
import { NewListSheet } from '../components/sheets'
import { Snackbar, TopBar } from '../components/ui'
import type { List } from '../core/schema'
import { budgetStatus, totals } from '../core/totals'
import { useText } from '../i18n'
import { useStore } from '../store'

function ListRow({ list }: { list: List }) {
  const t = useText()
  const sums = totals(list)
  const done = list.finishedAt !== null
  const total = done ? sums.cart : sums.planned
  const unpriced = done ? sums.unpricedInCart : sums.unpriced
  const status = list.budget !== null && sums.count > 0 ? budgetStatus(total, list.budget) : null
  return (
    <li>
      <Link href={done ? `/list/${list.id}/done` : `/list/${list.id}`} className="list-link">
        <span className="words">
          <span className="name" dir="auto">{list.name}</span>
          <span className="caption">
            {t.items(done ? sums.checked : sums.count)} · {t.money(total)}
            {unpriced > 0 && ` · ${t.lineIncomplete}`}
          </span>
        </span>
        {status && (status === 'over' || unpriced === 0) && <StatusLabel status={status} />}
      </Link>
    </li>
  )
}

export function Lists() {
  const t = useText()
  const { lists } = useStore().data
  const [creating, setCreating] = useState(false)
  const open = lists.filter((l) => l.finishedAt === null)
  const finished = lists.filter((l) => l.finishedAt !== null)
  return (
    <div className="page">
      <header>
        <TopBar title={t.myLists}>
          <Link href="/settings" className="icon-button" aria-label={t.settings}><Settings aria-hidden /></Link>
        </TopBar>
      </header>
      <main>
        {lists.length === 0 && (
          <div className="empty">
            <h2>{t.noLists}</h2>
            <p>{t.noListsHelp}</p>
          </div>
        )}
        <ul className="rows">{open.map((l) => <ListRow key={l.id} list={l} />)}</ul>
        {finished.length > 0 && (
          <>
            <h2 className="group">{t.finished}</h2>
            <ul className="rows">{finished.map((l) => <ListRow key={l.id} list={l} />)}</ul>
          </>
        )}
        <Link href="/about" className="text-button about">{t.about}</Link>
      </main>
      <div className="bottom">
        <Snackbar />
        <button type="button" className="button" onClick={() => setCreating(true)}>{t.newList}</button>
      </div>
      {creating && <NewListSheet onClose={() => setCreating(false)} />}
    </div>
  )
}
