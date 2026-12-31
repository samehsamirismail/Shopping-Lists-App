import { Plus } from 'lucide-react'
import { useId, useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import { addItems, keyOf, toItem } from '../core/lists'
import { formatAmount, formatQty } from '../core/money'
import { parseLine } from '../core/parse'
import type { Item, List } from '../core/schema'
import { crossesBudget, totals } from '../core/totals'
import { useText } from '../i18n'
import { getData, update, updateWithUndo, useStore } from '../store'
import { Sheet } from './ui'

export function QuickAdd({ list, autoFocus, onAdded }: { list: List; autoFocus?: boolean; onAdded: (item: Item) => void }) {
  const t = useText()
  const id = useId()
  const { data } = useStore()
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [said, setSaid] = useState('')
  const [pending, setPending] = useState<Item | null>(null)

  const parsed = parseLine(text)
  const preview = parsed && toItem(data, parsed, 0)
  const typed = keyOf(text)
  const onList = new Set(list.items.filter((i) => !i.checked).map((i) => keyOf(i.name)))
  const matches = typed.length < 2 ? [] : Object.entries(data.known)
    .filter(([key]) => key.includes(typed) && key !== typed && !onList.has(key))
    .slice(0, 3)

  const plannedWith = (item: Item) =>
    totals(addItems(getData(), list.id, [item]).lists.find((l) => l.id === list.id)!).planned

  function commit(item: Item) {
    update((s) => addItems(s, list.id, [item]))
    const now = getData().lists.find((l) => l.id === list.id)
    if (now) setSaid(t.added(item.name, t.money(totals(now).planned)))
    setText('')
    setPending(null)
    onAdded(item)
    input.current?.focus()
  }

  function tryAdd(line: string) {
    const result = parseLine(line)
    if (!result) return input.current?.focus()
    const item = toItem(getData(), result, Date.now())
    if (crossesBudget(totals(list).planned, plannedWith(item), list.budget)) setPending(item)
    else commit(item)
  }

  function paste(e: ClipboardEvent) {
    const lines = e.clipboardData.getData('text').split(/\r?\n/).filter((l) => l.trim())
    if (lines.length < 2) return
    e.preventDefault()
    const items = lines.slice(0, 200).flatMap((line) => {
      // Drop bullets and checkboxes from notes apps.
      const result = parseLine(line.replace(/^\s*(?:[-*•☐☑✓]|\[[ x]?\])\s*/i, ''))
      return result ? [toItem(getData(), result, Date.now())] : []
    })
    updateWithUndo(list.id, (s) => addItems(s, list.id, items), t.addedMany(items.length))
    setText('')
  }

  return (
    <form
      className="quick-add"
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        tryAdd(text)
      }}
    >
      {matches.length > 0 && (
        <div className="chips">
          {matches.map(([key, k]) => (
            <button type="button" key={key} onClick={() => tryAdd(k.name)}>
              <bdi>{k.name}</bdi> {k.price !== null && <b>{formatAmount(k.price)}</b>}
            </button>
          ))}
        </div>
      )}
      <label htmlFor={id}>{t.addLabel}</label>
      <div className="quick-row">
        <div className="input">
          <input
            ref={input}
            id={id}
            value={text}
            dir="auto"
            maxLength={120}
            autoComplete="off"
            enterKeyHint="done"
            autoFocus={autoFocus}
            placeholder={t.addPlaceholder}
            aria-describedby={`${id}-preview`}
            onChange={(e) => setText(e.target.value)}
            onPaste={paste}
          />
        </div>
        <button className="icon-button add" aria-label={t.add}><Plus aria-hidden /></button>
      </div>
      <p id={`${id}-preview`} className="caption preview">
        {preview && (
          <>
            <bdi>{preview.name}</bdi>
            {preview.qty !== 1000 && ` · ${t.qtyOnly(formatQty(preview.qty), preview.unit === 'kg')}`}
            {` · ${preview.price === null ? t.noPriceYet : `${parsed.price === null ? `${t.lastPrice} ` : ''}${t.money(preview.price)}`}`}
            {` · ${t.categories[preview.category]}`}
          </>
        )}
      </p>
      <span className="hidden" role="status">{said}</span>

      {pending && list.budget !== null && (
        <Sheet title={t.overTitle(plannedWith(pending) - list.budget)} onClose={() => setPending(null)}>
          <p>{t.overHelp(pending.name)}</p>
          <div className="stack">
            <button type="button" className="button" onClick={() => commit({ ...pending, left: true })}>{t.leaveOut}</button>
            <button type="button" className="button outlined" onClick={() => commit(pending)}>{t.addAnyway}</button>
            <button type="button" className="text-button" onClick={() => setPending(null)}>{t.cancel}</button>
          </div>
        </Sheet>
      )}
    </form>
  )
}
