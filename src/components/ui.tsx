import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState,
  type ButtonHTMLAttributes, type ReactNode, type TextareaHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Calendar, ChevronRight, CircleAlert, CircleCheck, Ellipsis } from 'lucide-react'
import type { SolutionStatus, Task } from '../lib/types'

/* ---------- Buttons ---------- */
export function Button({ variant = 'secondary', small, loading, className = '', children, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; small?: boolean; loading?: boolean }) {
  const v = variant === 'secondary' ? '' : variant
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} aria-busy={loading || undefined}
      className={`btn ${v} ${small ? 'sm' : ''} ${loading ? 'loading' : ''} ${className}`}>{children}</button>
  )
}

export function IconButton({ label, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" {...rest} className="icon-btn" aria-label={label} title={label}>{children}</button>
}

/* ---------- Page structure ---------- */
export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="crumbs">
      <ol>
        {items.map((it, i) => (
          <li key={i}>
            {i > 0 && <ChevronRight aria-hidden />}
            {it.to ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div className="grow">
        <h1>{title}</h1>
        {subtitle && <div className="meta" style={{ marginTop: 4 }}>{subtitle}</div>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  )
}

export function SectionHeader({ title, count, action }: { title: string; count?: number; action?: ReactNode }) {
  return (
    <div className="section-head">
      <h2>{title}{count !== undefined && <span className="count" aria-label={`${count} items`}>{count}</span>}</h2>
      {action}
    </div>
  )
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="list-empty">
      <p style={{ fontWeight: 500, color: 'var(--text)' }}>{title}</p>
      {text && <p className="meta" style={{ marginTop: 4 }}>{text}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  )
}

/** A whole-row link with an optional icon, title, subtitle and trailing content. Used for every navigable list. */
export function RowLink({ to, icon, title, sub, trailing }: { to: string; icon?: ReactNode; title: ReactNode; sub?: ReactNode; trailing?: ReactNode }) {
  return (
    <Link to={to} className="row-link">
      {icon && <span className="item-icon" aria-hidden>{icon}</span>}
      <span className="grow">
        <span className="title">{title}</span>
        {sub && <span className="sub">{sub}</span>}
      </span>
      {trailing}
      <ChevronRight className="chev" aria-hidden />
    </Link>
  )
}

/* ---------- Forms ---------- */
export function Field({ label, optional, error, children }: { label: string; optional?: boolean; error?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="label">{label}{optional && <span className="opt"> (optional)</span>}</span>
      {children}
      {error && <span className="error" role="alert">{error}</span>}
    </label>
  )
}

export function AutoTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px` }
  }, [props.value])
  return <textarea ref={ref} rows={1} {...props} />
}

export function DateChip({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [y, m, d] = value.split('-').map(Number)
  const text = new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <label className="date">
      <Calendar aria-hidden />
      <span>{text}</span>
      <input type="date" aria-label={`Due date ${text}. Change date`} value={value}
        onClick={(e) => e.currentTarget.showPicker?.()} onChange={(e) => e.target.value && onChange(e.target.value)} />
    </label>
  )
}

/* ---------- Status ---------- */
export function Status({ label, tone = '' }: { label: string; tone?: '' | 'blue' | 'amber' | 'green' }) {
  return <span className={`status ${tone}`}>{label}</span>
}

const SOL: Record<SolutionStatus, [string, '' | 'blue' | 'amber' | 'green']> = {
  requirement: ['Requirement', ''], pending: ['Pending', ''], proposed: ['Proposed', 'blue'],
  'needs-review': ['Needs review', 'amber'], confirmed: ['Confirmed', 'green'], shipped: ['Shipped', 'green'],
}
export const solutionStatusLabel = (s: SolutionStatus) => SOL[s]?.[0] ?? s
export function StatusBadge({ status }: { status: SolutionStatus }) {
  const [label, tone] = SOL[status] ?? [status, '']
  return <Status label={label} tone={tone} />
}

export const TASK_STATUSES: { value: 'todo' | 'in-progress' | 'in-review' | 'done'; label: string }[] = [
  { value: 'todo', label: 'To do' }, { value: 'in-progress', label: 'In progress' },
  { value: 'in-review', label: 'In review' }, { value: 'done', label: 'Completed' },
]
export const taskState = (t: Task) => (t.done ? 'done' : t.status ?? 'todo')
export function TaskStatus({ task }: { task: Task }) {
  const st = taskState(task)
  const tone = st === 'done' ? 'green' : st === 'in-progress' ? 'blue' : st === 'in-review' ? 'amber' : ''
  return <Status label={TASK_STATUSES.find((s) => s.value === st)!.label} tone={tone} />
}

/* ---------- Overflow menu ---------- */
/** "..." menu. The popup is drawn on top of the page (not inside the card), directly under its button. */
export function Menu({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const open = pos !== null
  const close = useCallback(() => setPos(null), [])
  function toggle() {
    if (open) return close()
    const r = btn.current!.getBoundingClientRect()
    setPos({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) })
  }
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => { const t = e.target as Node; if (!pop.current?.contains(t) && !btn.current?.contains(t)) close() }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { close(); btn.current?.focus() } }
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc)
    window.addEventListener('scroll', close, true); window.addEventListener('resize', close)
    pop.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    return () => {
      document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc)
      window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close)
    }
  }, [open, close])
  function arrows(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const items = [...(pop.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]
    const i = items.indexOf(document.activeElement as HTMLElement)
    items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus()
    e.preventDefault()
  }
  return (
    <>
      <button ref={btn} type="button" className="icon-btn" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Ellipsis /></button>
      {pos && createPortal(
        <div ref={pop} className="menu-pop" role="menu" style={{ top: pos.top, right: pos.right }} onKeyDown={arrows}>{children(close)}</div>,
        document.body,
      )}
    </>
  )
}
export function MenuItem({ children, danger, current, onClick }: { children: ReactNode; danger?: boolean; current?: boolean; onClick: () => void }) {
  return <button type="button" role="menuitem" className={danger ? 'danger' : ''} aria-current={current || undefined} onClick={onClick}>{children}{current && <span className="muted"> (current)</span>}</button>
}

/* ---------- Toasts and confirmation dialog ---------- */
interface ConfirmOpts { title: string; body: string; confirmLabel: string; destructive?: boolean }
interface Feedback { toast: (text: string, kind?: 'success' | 'error') => void; confirm: (o: ConfirmOpts) => Promise<boolean> }
const FeedbackCtx = createContext<Feedback>({ toast: () => {}, confirm: async () => false })
export const useFeedback = () => useContext(FeedbackCtx)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; text: string; kind: string }[]>([])
  const [dlg, setDlg] = useState<{ o: ConfirmOpts; done: (v: boolean) => void } | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  const toast = useCallback((text: string, kind: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500)
  }, [])
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setDlg({ o, done: resolve })), [])
  useEffect(() => { if (dlg) ref.current?.showModal() }, [dlg])
  const finish = (v: boolean) => { dlg?.done(v); setDlg(null) }
  return (
    <FeedbackCtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
            {t.kind === 'error' ? <CircleAlert aria-hidden /> : <CircleCheck aria-hidden />}<span>{t.text}</span>
          </div>
        ))}
      </div>
      {dlg && (
        <dialog ref={ref} className="dialog" aria-labelledby="dlg-title" aria-describedby="dlg-body"
          onCancel={(e) => { e.preventDefault(); finish(false) }} onClick={(e) => e.target === ref.current && finish(false)}>
          <h2 id="dlg-title">{dlg.o.title}</h2>
          <p id="dlg-body" className="meta" style={{ margin: '8px 0 24px', fontSize: 14 }}>{dlg.o.body}</p>
          <div className="row end">
            <Button autoFocus onClick={() => finish(false)}>Cancel</Button>
            <Button variant={dlg.o.destructive ? 'danger' : 'primary'} onClick={() => finish(true)}>{dlg.o.confirmLabel}</Button>
          </div>
        </dialog>
      )}
    </FeedbackCtx.Provider>
  )
}

/* ---------- Move dialog ---------- */
export interface MoveGroup { label: string; options: { value: string; label: string }[] }
/** Pick a destination from a grouped list, then confirm. Closes with Esc or Cancel. */
export function MoveDialog({ title, body, label, groups, confirmLabel, warn, onClose, onConfirm }: {
  title: string; body: string; label: string; groups: MoveGroup[]; confirmLabel: string
  warn?: (value: string) => string | undefined; onClose: () => void; onConfirm: (value: string) => Promise<void>
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { ref.current?.showModal() }, [])
  const empty = groups.every((g) => g.options.length === 0)
  const note = value ? warn?.(value) : undefined
  async function go() {
    setBusy(true); setErr('')
    try { await onConfirm(value) } catch (e) { setErr(e instanceof Error ? e.message : 'Could not move'); setBusy(false) }
  }
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="mv-title" onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => e.target === ref.current && onClose()}>
      <h2 id="mv-title">{title}</h2>
      <p className="meta" style={{ margin: '8px 0 16px', fontSize: 14 }}>{empty ? 'There is nowhere else to move this yet. Create another one first.' : body}</p>
      {!empty && (
        <label className="field">
          <span className="label">{label}</span>
          <select className="select" autoFocus value={value} onChange={(e) => setValue(e.target.value)}>
            <option value="" disabled>Choose…</option>
            {groups.filter((g) => g.options.length).map((g) => (
              <optgroup key={g.label} label={g.label}>{g.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
            ))}
          </select>
        </label>
      )}
      {note && <p className="meta" style={{ marginTop: 12, color: 'var(--warn)', fontSize: 14 }}>{note}</p>}
      {err && <p className="error" role="alert" style={{ marginTop: 8 }}>{err}</p>}
      <div className="row end" style={{ marginTop: 24 }}>
        <Button onClick={onClose}>Cancel</Button>
        {!empty && <Button variant="primary" disabled={!value} loading={busy} onClick={go}>{confirmLabel}</Button>}
      </div>
    </dialog>
  )
}
