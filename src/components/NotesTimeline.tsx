import { useState } from 'react'
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { addItem, removeItem, updateItem, useDocs } from '../lib/data'
import { shortDate, todayStr } from '../lib/dates'
import { NOTE_TAGS, TagChip } from '../lib/noteTags'
import type { Note, NoteTag, Solution } from '../lib/types'
import { Button, EmptyState, Field, Menu, MenuItem, useFeedback } from './ui'

interface Draft { tag: NoteTag; title: string; body: string; date: string; linkLabel: string; linkUrl: string }
const blank = (): Draft => ({ tag: 'general', title: '', body: '', date: todayStr(), linkLabel: '', linkUrl: '' })
const fromNote = (n: Note): Draft => ({ tag: n.tag, title: n.title, body: n.body, date: n.date, linkLabel: n.link?.label ?? '', linkUrl: n.link?.url ?? '' })

function NoteForm({ initial, submitLabel, onCancel, onSave }: { initial: Draft; submitLabel: string; onCancel: () => void; onSave: (d: Draft) => Promise<void> }) {
  const [d, setD] = useState(initial)
  const [err, setErr] = useState('')
  const [linkErr, setLinkErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof Draft, v: string) => { setD({ ...d, [k]: v }); setErr(''); setLinkErr('') }
  async function submit() {
    if (busy) return
    if (!d.title.trim() && !d.body.trim()) return setErr('Add a title or a note.')
    if (d.linkUrl.trim() && !/^https?:\/\//i.test(d.linkUrl.trim())) return setLinkErr('Links must start with http:// or https://')
    setBusy(true)
    try { await onSave(d) } catch { setBusy(false) } // the caller shows the error; the form keeps what was typed
  }
  return (
    <form className="card form-card active" noValidate onSubmit={(e) => { e.preventDefault(); submit() }}>
      <div className="form">
        <div className="field">
          <span className="label" id="tag-label">Tag</span>
          <div className="tag-picker" role="radiogroup" aria-labelledby="tag-label">
            {NOTE_TAGS.map(({ id, label, desc, Icon }) => (
              <label key={id} className={`tag-opt ${d.tag === id ? 'on' : ''}`}>
                <input type="radio" name="tag" className="sr-only" checked={d.tag === id} onChange={() => set('tag', id)} />
                <span className={`tag-ico t-${id}`} aria-hidden><Icon /></span>
                <span><span className="tag-name">{label}</span><span className="tag-desc">{desc}</span></span>
              </label>
            ))}
          </div>
        </div>
        <Field label="Title" optional error={err}><input className="input" value={d.title} placeholder="For example, Updated design with helper text" onChange={(e) => set('title', e.target.value)} /></Field>
        <Field label="Note" optional><textarea className="textarea" value={d.body} placeholder="What happened, what you decided, and why" onChange={(e) => set('body', e.target.value)} /></Field>
        <Field label="Date"><input className="input" style={{ maxWidth: 200 }} type="date" value={d.date} onChange={(e) => e.target.value && set('date', e.target.value)} /></Field>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow" style={{ minWidth: 200 }}><Field label="Link name" optional><input className="input" value={d.linkLabel} placeholder="Figma, Closing details" onChange={(e) => set('linkLabel', e.target.value)} /></Field></div>
          <div className="grow" style={{ minWidth: 240 }}><Field label="Link address" optional error={linkErr}><input className="input" value={d.linkUrl} placeholder="https://" onChange={(e) => set('linkUrl', e.target.value)} /></Field></div>
        </div>
      </div>
      <div className="form-actions">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={busy}>{submitLabel}</Button>
      </div>
    </form>
  )
}

function NoteCard({ wid, n, onEdit }: { wid: string; n: Note; onEdit: () => void }) {
  const { toast, confirm } = useFeedback()
  async function remove() {
    const ok = await confirm({ title: 'Delete this note?', body: `“${n.title || 'Untitled note'}” will be permanently deleted. This cannot be undone.`, confirmLabel: 'Delete note', destructive: true })
    if (ok) removeItem(wid, 'notes', n.id).then(() => toast('Note deleted')).catch((e) => toast(`Not deleted: ${e.message}`, 'error'))
  }
  return (
    <div className="note">
      <div className="note-head">
        <TagChip tag={n.tag} />
        <h4 className="note-title">{n.title}</h4>
        <Menu label={`Actions for note: ${n.title || 'untitled'}`}>
          {(close) => (<>
            <MenuItem onClick={() => { close(); onEdit() }}><Pencil aria-hidden />Edit note</MenuItem>
            <MenuItem danger onClick={() => { close(); remove() }}><Trash2 aria-hidden />Delete note</MenuItem>
          </>)}
        </Menu>
      </div>
      {n.body && <p className="pre note-body">{n.body}</p>}
      {n.link && (
        <a className="note-link" href={n.link.url} target="_blank" rel="noopener noreferrer">
          <span className="grow">{n.link.label || n.link.url}</span><ExternalLink aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </div>
  )
}

/** Everything done on a solution, newest first, as a timeline. */
export function NotesTimeline({ wid, s }: { wid: string; s: Solution }) {
  const q = useDocs<Note>(wid, 'notes', [['solutionId', s.id]])
  const { toast } = useFeedback()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const notes = [...q.items].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)

  const payload = (d: Draft) => ({
    tag: d.tag, title: d.title.trim(), body: d.body.trim(), date: d.date,
    link: d.linkUrl.trim() ? { label: d.linkLabel.trim(), url: d.linkUrl.trim() } : null,
  })
  async function create(d: Draft) {
    try {
      await addItem(wid, 'notes', { solutionId: s.id, featureId: s.featureId, ...payload(d) })
      updateItem(wid, 'solutions', s.id, {}) // bumps "recently updated"
      toast('Note added'); setAdding(false)
    } catch (e) { toast(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`, 'error'); throw e }
  }
  async function edit(id: string, d: Draft) {
    try { await updateItem(wid, 'notes', id, payload(d)); toast('Note saved'); setEditing(null) }
    catch (e) { toast(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`, 'error'); throw e }
  }

  return (
    <section className="card">
      <div className="section-head">
        <h3>Notes and activity</h3>
        {!adding && <Button small onClick={() => setAdding(true)}><Plus />Add note</Button>}
      </div>
      {q.error && <p className="error" role="alert">{q.error}</p>}
      {adding && <div style={{ marginBottom: 24 }}><NoteForm initial={blank()} submitLabel="Add note" onCancel={() => setAdding(false)} onSave={create} /></div>}
      {q.loading ? <p className="meta">Loading…</p>
        : notes.length === 0 && !adding ? <EmptyState title="No notes yet" text="Record design updates, decisions, feedback and handoffs here as you work." />
        : (
          <ol className="timeline">
            {notes.map((n) => (
              <li key={n.id}>
                <time className="tl-date" dateTime={n.date}>{shortDate(n.date)}</time>
                <span className="tl-dot" aria-hidden />
                {editing === n.id
                  ? <NoteForm initial={fromNote(n)} submitLabel="Save note" onCancel={() => setEditing(null)} onSave={(d) => edit(n.id, d)} />
                  : <NoteCard wid={wid} n={n} onEdit={() => setEditing(n.id)} />}
              </li>
            ))}
          </ol>
        )}
    </section>
  )
}
