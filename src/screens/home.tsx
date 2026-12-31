import { useState } from 'react'
import { Link } from 'wouter'
import { Row } from '../components/list'
import { LanguageChoice, NewListSheet } from '../components/sheets'
import type { Item } from '../core/schema'
import { formatAmount } from '../core/money'
import { useText } from '../i18n'
import { useStore } from '../store'

export function Home() {
  const t = useText()
  const { lists } = useStore().data
  const [creating, setCreating] = useState(false)
  const day = 24 * 60 * 60 * 1000
  const sample = (id: string, name: string, price: number, rest: Partial<Item> = {}): Item => ({
    id, name, price, category: 'other', unit: 'each', qty: 1000, guess: false, priceDate: Date.now() - 7 * day, left: false, checked: false, ...rest,
  })
  return (
    <main className="home">
      <div className="home-bar">
        <span className="brand">{t.appName}</span>
        <LanguageChoice />
      </div>
      <div className="home-grid">
        <div>
          <h1>{t.homeTitle}</h1>
          <p>{t.homeIntro}</p>
          <div className="stack">
            {lists.length > 0 ? (
              <Link href="/lists" className="button">{t.homeOpen}</Link>
            ) : (
              <button type="button" className="button" onClick={() => setCreating(true)}>{t.homeStart}</button>
            )}
            <Link href="/settings" className="text-button">{t.homeRestore}</Link>
          </div>
          <p className="caption">{t.homePrivate}</p>
        </div>
        <figure>
          <figcaption className="caption">{t.example}</figcaption>
          <ul className="rows">
            <Row item={sample('ex1', t.exampleItems.rice, 6895)} />
            <Row item={sample('ex2', t.exampleItems.milk, 1150, { qty: 2000, guess: true })} />
          </ul>
          <div className="budget-line"><span>{t.lineEnds}</span><span>{t.left(805)}</span></div>
          <ul className="rows">
            <Row item={sample('ex3', t.exampleItems.oil, 2150)} />
          </ul>
          <p className="caption example-sum">{t.budget} {formatAmount(10000)} · {t.listTotal} {formatAmount(9195)}</p>
        </figure>
      </div>
      <section>
        <h2>{t.howTitle}</h2>
        <ol className="how">
          {t.how.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      {creating && <NewListSheet onClose={() => setCreating(false)} />}
    </main>
  )
}
