import { ArrowLeft, Check, CircleAlert, Info, TriangleAlert, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { formatAmount, parseAmount } from '../core/money'
import { useText } from '../i18n'
import { hideSnack, useStore } from '../store'

export function TopBar({ title, back, children }: { title: string; back?: string; children?: ReactNode }) {
  const t = useText()
  return (
    <div className="topbar">
      {back && (
        <Link href={back} className="icon-button" aria-label={t.back}>
          <ArrowLeft className="flip" aria-hidden />
        </Link>
      )}
      <h1>{title}</h1>
      {children}
    </div>
  )
}

export function Notice({ kind = 'info', children, action }: { kind?: 'info' | 'warning' | 'error'; children: ReactNode; action?: ReactNode }) {
  const Icon = kind === 'info' ? Info : kind === 'warning' ? TriangleAlert : CircleAlert
  return (
    <div className={`notice ${kind}`} role={kind === 'info' ? 'status' : 'alert'}>
      <Icon size={20} aria-hidden />
      <p>{children}</p>
      {action}
    </div>
  )
}

/** A native dialog: it traps focus, closes with Escape and returns focus on its own. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const t = useText()
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet-body">
        <div className="sheet-head">
          <h2 id={id} tabIndex={-1} autoFocus>
            {title}
          </h2>
          <button type="button" className="icon-button" aria-label={t.close} onClick={onClose}>
            <X aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string | null
  help?: string
  prefix?: string
  numeric?: boolean
  autoFocus?: boolean
  maxLength?: number
}

export function Field({ label, value, onChange, error, help, prefix, numeric, autoFocus, maxLength }: FieldProps) {
  const id = useId()
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (autoFocus) ref.current?.select()
  }, [autoFocus])
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={error ? 'input invalid' : 'input'}>
        {prefix && <span aria-hidden>{prefix}</span>}
        <input
          ref={ref}
          id={id}
          value={value}
          dir={numeric ? 'ltr' : 'auto'}
          inputMode={numeric ? 'decimal' : undefined}
          autoComplete="off"
          maxLength={maxLength}
          aria-invalid={!!error}
          aria-describedby={error || help ? `${id}-note` : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {error ? (
        <p id={`${id}-note`} className="error">
          <CircleAlert size={16} aria-hidden /> {error}
        </p>
      ) : (
        help && <p id={`${id}-note`} className="caption">{help}</p>
      )}
    </div>
  )
}

/** State for an amount field that may be left empty. */
export function useAmount(start: number | null) {
  const t = useText()
  const [text, setText] = useState(start === null ? '' : formatAmount(start))
  const [error, setError] = useState<string | null>(null)
  return {
    text,
    value: text.trim() ? parseAmount(text) : null,
    field: { value: text, error, numeric: true, prefix: t.currency },
    set: (next: string) => {
      setText(next)
      if (error && (!next.trim() || parseAmount(next) !== null)) setError(null)
    },
    check: () => {
      const bad = text.trim() !== '' && parseAmount(text) === null
      setError(bad ? t.amountError : null)
      return !bad
    },
  }
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; lang?: string }[]; onChange: (value: T) => void }) {
  const name = useId()
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value} lang={o.lang}>
            <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
            <Check size={16} aria-hidden />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Snackbar() {
  const { snack } = useStore()
  const t = useText()
  useEffect(() => {
    if (!snack) return
    const timer = setTimeout(hideSnack, snack.undo ? 10_000 : 5_000)
    return () => clearTimeout(timer)
  }, [snack])
  return (
    <div className="snack-area" role="status">
      {snack && (
        <div className="snack" key={snack.id}>
          <span>{snack.text}</span>
          {snack.undo && (
            <button
              type="button"
              onClick={() => {
                snack.undo?.()
                hideSnack()
              }}
            >
              {t.undo}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
