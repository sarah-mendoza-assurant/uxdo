import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Calendar, Ellipsis } from 'lucide-react'
import type { SolutionStatus } from '../lib/types'

/** Shared button. variant: primary | secondary (default) | ghost | danger. */
export function Button({ variant = 'secondary', small, loading, className = '', children, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; small?: boolean; loading?: boolean }) {
  const v = variant === 'secondary' ? '' : variant
  return (
    <button {...rest} disabled={rest.disabled || loading} className={`btn ${v} ${small ? 'sm' : ''} ${loading ? 'loading' : ''} ${className}`}>
      {children}
    </button>
  )
}

export function IconButton({ label, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button {...rest} className="icon-btn" aria-label={label} title={label}>{children}</button>
}

/** Visible label above a control. Pass optional to mark it "(optional)". */
export function Field({ label, optional, children }: { label: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="field">
      <span className="label">{label}{optional && <span className="opt"> (optional)</span>}</span>
      {children}
    </label>
  )
}

/** Status colours: neutral = not started, blue = in progress, amber = needs review, green = done. */
const STATUS_TONE: Record<SolutionStatus, string> = {
  requirement: '', pending: '', proposed: 'blue', 'needs-review': 'amber', confirmed: 'green', shipped: 'green',
}
export function StatusBadge({ status }: { status: SolutionStatus }) {
  return <span className={`status ${STATUS_TONE[status] ?? ''}`}>{status}</span>
}

/** A textarea that grows to fit its text, so long titles wrap instead of being cut off. */
export function AutoTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px` }
  }, [props.value])
  return <textarea ref={ref} rows={1} {...props} />
}

/** A date shown as "Dec 1, 2026"; clicking opens the native date picker. */
export function DateChip({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [y, m, d] = value.split('-').map(Number)
  const text = new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <label className="date">
      <Calendar aria-hidden />
      <span>{text}</span>
      <input type="date" aria-label={`Due date, ${text}. Change date`} value={value}
        onClick={(e) => e.currentTarget.showPicker?.()} onChange={(e) => e.target.value && onChange(e.target.value)} />
    </label>
  )
}

/** "..." menu. Items close the menu when picked. */
export function Menu({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div className="menu" ref={ref}>
      <button className="btn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><Ellipsis /></button>
      {open && <div className="menu-pop" role="menu">{children(() => setOpen(false))}</div>}
    </div>
  )
}
