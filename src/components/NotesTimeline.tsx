import { useState } from 'react'
import { useRef } from 'react'
import { ExternalLink, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { addItem, deleteNote, updateItem, useDocs } from '../lib/data'
import { shortDate, todayStr } from '../lib/dates'
import { NOTE_TAGS, TagChip } from '../lib/noteTags'
import { ACCEPT, checkFile, deleteAttachments, uploadAttachment, uploadsEnabled } from '../lib/storage'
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
  function addFiles(list: FileList | null) {
    const picked = [...(list ?? [])]
    const bad = picked.map(checkFile).find(Boolean)
    setFileErr(bad ?? '')
    setD({ ...d, files: [...d.files, ...picked.filter((f) => !checkFile(f))] })
    if (pick.current) pick.current.value = ''
  }
  async function submit() {
    if (busy) return
    if (!d.title.trim() && !d.body.trim() && !d.kept.length && !d.files.length) return setErr('Add a title, a note or a file.')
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
        <div className="field">
          <span className="label">Files<span className="opt"> (optional)</span></span>
          <PendingFiles kept={d.kept} files={d.files} onRemoveKept={(id) => setD({ ...d, kept: d.kept.filter((a) => a.id !== id) })} onRemoveFile={(i) => setD({ ...d, files: d.files.filter((_, j) => j !== i) })} />
          {!uploadsEnabled ? <p className="meta">File uploads are not set up yet.</p>
            : isDemo ? <p className="meta">File uploads are not available in demo mode.</p>
            : <>
              <input ref={pick} type="file" className="sr-only" multiple accept={ACCEPT} id="note-files" tabIndex={-1} onChange={(e) => addFiles(e.target.files)} />
              <div><Button onClick={() => pick.current?.click()}><Paperclip />Add files</Button></div>
              <p className="meta">Images, PDF or Word documents, up to 10 MB each.</p>
              {fileErr && <p className="error" role="alert">{fileErr}</p>}
            </>}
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
      <AttachmentList items={n.attachments ?? []} />
      {n.link && (
        <a className="note-link" href={n.link.url} target="_blank" rel="noopener noreferrer">
          <span className="grow">{n.link.label || n.link.url}</span><ExternalLink aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </div>
  )
}

function friendly(e: unknown) {
  const m = e instanceof Error ? e.message : 'unknown error'
  return /storage\//.test(m) ? 'the file could not be uploaded. Check that file storage is turned on in Firebase and its rules are published.' : m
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
  /** Upload the chosen files; if one fails, remove the ones already uploaded so nothing is left behind. */
  async function upload(files: File[]): Promise<Attachment[]> {
    const done: Attachment[] = []
    try { for (const f of files) done.push(await uploadAttachment(wid, s.id, f)) }
    catch (e) { await deleteAttachments(done); throw e }
    return done
  }
  async function create(d: Draft) {
    try {
      const atts = await upload(d.files)
      await addItem(wid, 'notes', { solutionId: s.id, featureId: s.featureId, visibility: s.visibility, ...payload(d, atts) })
      updateItem(wid, 'solutions', s.id, {}) // bumps "recently updated"
      toast('Note added'); setAdding(false)
    } catch (e) { toast(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`, 'error'); throw e }
  }
  async function edit(id: string, d: Draft) {
    try {
      const original = notes.find((n) => n.id === id)?.attachments ?? []
      const added = await upload(d.files)
      await updateItem(wid, 'notes', id, { ...payload(d, [...d.kept, ...added]), visibility: s.visibility })
      await deleteAttachments(original.filter((a) => !d.kept.some((k) => k.id === a.id)))
      toast('Note saved'); setEditing(null)
    }
    catch (e) { toast(`Not saved: ${friendly(e)}`, 'error'); throw e }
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
