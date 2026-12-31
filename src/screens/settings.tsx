import { Download, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'wouter'
import { LanguageChoice } from '../components/sheets'
import { Field, Notice, Sheet, Snackbar, TopBar, useAmount } from '../components/ui'
import { emptyState } from '../core/lists'
import { State } from '../core/schema'
import { useText } from '../i18n'
import { dismissProblem, showSnack, update, useStore } from '../store'

export function Settings() {
  const t = useText()
  const { data } = useStore()
  const budget = useAmount(data.settings.defaultBudget)
  const file = useRef<HTMLInputElement>(null)
  const [incoming, setIncoming] = useState<State | null>(null)
  const [bad, setBad] = useState(false)
  const [deleting, setDeleting] = useState(false)

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `grocery-budget-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  async function open(chosen: File | undefined) {
    setBad(false)
    if (!chosen) return
    try {
      if (chosen.size > 10_000_000) throw new Error('too large')
      setIncoming(State.parse(JSON.parse(await chosen.text())))
    } catch {
      setBad(true)
    }
    if (file.current) file.current.value = ''
  }

  return (
    <div className="page">
      <header><TopBar title={t.settings} back={data.lists.length > 0 ? '/lists' : '/'} /></header>
      <main className="settings">
        <LanguageChoice />
        <form
          noValidate
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            if (!budget.check()) return
            update((s) => ({ ...s, settings: { ...s.settings, defaultBudget: budget.value } }))
            showSnack(t.budgetSaved)
          }}
        >
          <Field label={t.defaultBudget} help={t.defaultBudgetHelp} {...budget.field} onChange={budget.set} />
          <button className="button outlined">{t.saveBudget}</button>
        </form>
        <section>
          <h2>{t.installTitle}</h2>
          <p>{t.installHelp}</p>
          <p>{t.installSafari}</p>
        </section>
        <section>
          <h2>{t.yourData}</h2>
          <p>{t.dataHelp}</p>
          {bad && <Notice kind="error">{t.restoreBad}</Notice>}
          <div className="stack">
            <button type="button" className="button outlined" onClick={download}><Download size={20} aria-hidden /> {t.backup}</button>
            <button type="button" className="button outlined" onClick={() => file.current?.click()}><Upload size={20} aria-hidden /> {t.restore}</button>
            <input ref={file} type="file" accept="application/json,.json" hidden aria-label={t.restore} onChange={(e) => void open(e.target.files?.[0])} />
            <button type="button" className="text-button danger" onClick={() => setDeleting(true)}><Trash2 size={20} aria-hidden /> {t.deleteAll}</button>
          </div>
        </section>
        <Link href="/about" className="text-button">{t.about}</Link>
      </main>
      <div className="bottom bare"><Snackbar /></div>
      {incoming && (
        <Sheet title={t.restoreTitle} onClose={() => setIncoming(null)}>
          <p>{t.restoreHelp(incoming.lists.length)}</p>
          <div className="stack">
            <button
              type="button"
              className="button"
              onClick={() => {
                update(() => incoming)
                dismissProblem()
                budget.set(incoming.settings.defaultBudget === null ? '' : String(incoming.settings.defaultBudget / 100))
                setIncoming(null)
                showSnack(t.restored)
              }}
            >
              {t.restoreYes}
            </button>
            <button type="button" className="button outlined" onClick={() => setIncoming(null)}>{t.restoreNo}</button>
          </div>
        </Sheet>
      )}
      {deleting && (
        <Sheet title={t.deleteTitle} onClose={() => setDeleting(false)}>
          <p>{t.deleteHelp}</p>
          <div className="stack">
            <button
              type="button"
              className="button delete"
              onClick={() => {
                update((s) => emptyState(s.settings.language))
                localStorage.removeItem('grocery-budget-damaged')
                budget.set('')
                setDeleting(false)
                showSnack(t.deleted)
              }}
            >
              {t.deleteYes}
            </button>
            <button type="button" className="button outlined" onClick={() => setDeleting(false)}>{t.deleteNo}</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
