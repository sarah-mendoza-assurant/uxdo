import { useState } from 'react'
import { useRef } from 'react'
import { ExternalLink, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { createNote, deleteNote, saveNote, updateItem, useDocs } from '../lib/data'
import { shortDate, todayStr } from '../lib/dates'
import { NOTE_TAGS, TagChip } from '../lib/noteTags'
import { ACCEPT, MAX_FILES_PER_NOTE, checkFile, prepareAttachment, type Prepared } from '../lib/files'
import type { Attachment, Note, NoteTag, Solution } from '../lib/types'
import { AttachmentList, PendingFiles } from './Attachments'
import { Button, EmptyState, Field, Menu, MenuItem, useFeedback } from './ui'

interface Draft { tag: NoteTag; title: string; body: string; date: string; linkLabel: string; linkUrl: string; kept: Attachment[]; files: File[] }
const blank = (): Draft => ({ tag: 'general', title: '', body: '', date: todayStr(), linkLabel: '', linkUrl: '', kept: [], files: [] })
const fromNote = (n: Note): Draft => ({ tag: n.tag, title: n.title, body: n.body, date: n.date, linkLabel: n.link?.label ?? '', linkUrl: n.link?.url ?? '', kept: n.attachments ?? [], files: [] })

function NoteForm({ initial, submitLabel, onCancel, onSave }: { initial: Draft; submitLabel: string; onCancel: () => void; onSave: (d: Draft) => Promise<void> }) {
  const [d, setD] = useState(initial)
  const [err, setErr] = useState('')
  const [linkErr, setLinkErr] = useState('')
  const [busy, setBusy] = useState(false)
  const { isDemo } = useAuth()
  const pick = useRef<HTMLInputElement>(null)
  const [fileErr, setFileErr] = useState('')
  const set = (k: keyof Draft, v: string) => { setD({ ...d, [k]: v }); setErr(''); setLinkErr('') }
  const [over, setOver] = useState(false)
  function addFiles(list: FileList | File[] | null) {
    const picked = [...(list ?? [])]
    if (!picked.length || isDemo) return
    const bad = picked.map(checkFile).find(Boolean)
    const ok = picked.filter((f) => !checkFile(f))
    const room = MAX_FILES_PER_NOTE - d.kept.length - d.files.length
    setFileErr(bad ?? (ok.length > room ? `A note can have up to ${MAX_FILES_PER_NOTE} files.` : ''))
    setD({ ...d, files: [...d.files, ...ok.slice(0, Math.max(0, room))] })
    if (pick.current) pick.current.value = ''
  }
  /** Pasting a screenshot (or copied image) from the clipboard attaches it. */
  function onPaste(e: React.ClipboardEvent) {
    const imgs = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'))
    if (!imgs.length) return
    e.preventDefault()
    addFiles(imgs.map((f, i) => new File([f], `Screenshot ${new Date().toISOString().slice(0, 16).replace('T', ' ')}${imgs.length > 1 ? ` (${i + 1})` : ''}.png`, { type: f.type })))
  }
  async function submit() {
    if (busy) return
    if (!d.title.trim() && !d.body.trim() && !d.kept.length && !d.files.length) return setErr('Add a title, a note or a file.')
    if (d.linkUrl.trim() && !/^https?:\/\//i.test(d.linkUrl.trim())) return setLinkErr('Links must start with http:// or https://')
    setBusy(true)
    try { await onSave(d) } catch { setBusy(false) } // the caller shows the error; the form keeps what was typed
  }
  return (
    <form className="card form-card active" noValidate onPaste={onPaste} onSubmit={(e) => { e.preventDefault(); submit() }}>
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
        <div className="field">
          <span className="label">Files<span className="opt"> (optional)</span></span>
          <PendingFiles kept={d.kept} files={d.files} onRemoveKept={(id) => setD({ ...d, kept: d.kept.filter((a) => a.id !== id) })} onRemoveFile={(i) => setD({ ...d, files: d.files.filter((_, j) => j !== i) })} />
          {isDemo ? <p className="meta">File uploads are not available in demo mode.</p> : (
            <div className={`dropzone ${over ? 'over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files) }}>
              <input ref={pick} type="file" className="sr-only" multiple accept={ACCEPT} tabIndex={-1} onChange={(e) => addFiles(e.target.files)} />
              <p>Drag files here, paste a screenshot, or</p>
              <Button onClick={() => pick.current?.click()}><Paperclip />Choose files</Button>
              <p className="meta">Images (shrunk automatically), plus PDF or Word files up to 700 KB. Up to {MAX_FILES_PER_NOTE} per note.</p>
              {fileErr && <p className="error" role="alert">{fileErr}</p>}
            </div>
          )}
        </div>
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

function NoteCard({ wid, n, onEdit, readOnly }: { wid: string; n: Note; onEdit: () => void; readOnly: boolean }) {
  const { toast, confirm } = useFeedback()
  async function remove() {
    const ok = await confirm({ title: 'Delete this note?', body: `“${n.title || 'Untitled note'}” and its attached files will be permanently deleted. This cannot be undone.`, confirmLabel: 'Delete note', destructive: true })
    if (ok) deleteNote(wid, n).then(() => toast('Note deleted')).catch((e) => toast(`Not deleted: ${e.message}`, 'error'))
  }
  return (
    <div className="note">
      <div className="note-head">
        <TagChip tag={n.tag} />
        <h4 className="note-title">{n.title}</h4>
        {!readOnly && <Menu label={`Actions for note: ${n.title || 'untitled'}`}>
          {(close) => (<>
            <MenuItem onClick={() => { close(); onEdit() }}><Pencil aria-hidden />Edit note</MenuItem>
            <MenuItem danger onClick={() => { close(); remove() }}><Trash2 aria-hidden />Delete note</MenuItem>
          </>)}
        </Menu>}
      </div>
      {n.body && <p className="pre note-body">{n.body}</p>}
      <AttachmentList wid={wid} noteId={n.id} items={n.attachments ?? []} />
      {n.link && (
        <a className="note-link" href={n.link.url} target="_blank" rel="noopener noreferrer">
          <span className="grow">{n.link.label || n.link.url}</span><ExternalLink aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </div>
  )
}

/** Everything done on a solution, newest first, as a timeline. */
export function NotesTimeline({ wid, s, readOnly = false }: { wid: string; s: Solution; readOnly?: boolean }) {
  // Visitors may only query public notes (the database rules require it).
  const q = useDocs<Note>(wid, 'notes', readOnly ? [['solutionId', s.id], ['visibility', 'public']] : [['solutionId', s.id]])
  const { toast } = useFeedback()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const notes = [...q.items].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)

  const payload = (d: Draft, attachments: Attachment[]) => ({
    tag: d.tag, title: d.title.trim(), body: d.body.trim(), date: d.date, attachments,
    link: d.linkUrl.trim() ? { label: d.linkLabel.trim(), url: d.linkUrl.trim() } : null,
  })
  /** Prepare (shrink/encode) the chosen files. Nothing is saved until every file is ready. */
  const prepare = (files: File[]): Promise<Prepared[]> => Promise.all(files.map(prepareAttachment))
  async function create(d: Draft) {
    try {
      const added = await prepare(d.files)
      await createNote(wid, { solutionId: s.id, featureId: s.featureId, visibility: s.visibility, ...payload(d, added.map((p) => p.att)) }, added)
      updateItem(wid, 'solutions', s.id, {}) // bumps "recently updated"
      toast('Note added'); setAdding(false)
    } catch (e) { toast(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`, 'error'); throw e }
  }
  async function edit(id: string, d: Draft) {
    try {
      const note = notes.find((n) => n.id === id)!
      const added = await prepare(d.files)
      await saveNote(wid, note, { ...payload(d, []), visibility: s.visibility }, d.kept, added)
      toast('Note saved'); setEditing(null)
    } catch (e) { toast(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`, 'error'); throw e }
  }

  return (
    <section className="card">
      <div className="section-head">
        <h3>Notes and activity</h3>
        {!readOnly && !adding && <Button small onClick={() => setAdding(true)}><Plus />Add note</Button>}
      </div>
      {q.error && <p className="error" role="alert">{q.error}</p>}
      {adding && <div style={{ marginBottom: 24 }}><NoteForm initial={blank()} submitLabel="Add note" onCancel={() => setAdding(false)} onSave={create} /></div>}
      {q.loading ? <p className="meta">Loading…</p>
        : notes.length === 0 && !adding ? <EmptyState title="No notes yet" text={readOnly ? undefined : 'Record design updates, decisions, feedback and handoffs here as you work.'} />
        : (
          <ol className="timeline">
            {notes.map((n) => (
              <li key={n.id}>
                <time className="tl-date" dateTime={n.date}>{shortDate(n.date)}</time>
                <span className="tl-dot" aria-hidden />
                {editing === n.id
                  ? <NoteForm initial={fromNote(n)} submitLabel="Save note" onCancel={() => setEditing(null)} onSave={(d) => edit(n.id, d)} />
                  : <NoteCard wid={wid} n={n} readOnly={readOnly} onEdit={() => setEditing(n.id)} />}
              </li>
            ))}
          </ol>
        )}
    </section>
  )
}
