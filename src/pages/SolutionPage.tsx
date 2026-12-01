import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FolderInput, Plus, Trash2, X } from 'lucide-react'
import { QuickAddTask, TaskRow } from '../components/TaskList'
import { Breadcrumbs, Button, EmptyState, Field, IconButton, Menu, MenuItem, MoveDialog, PageHeader, StatusBadge, useFeedback } from '../components/ui'
import { useAuth } from '../lib/auth'
import { deleteSolution, moveSolution, updateItem, useDocById, useDocs } from '../lib/data'
import { todayStr } from '../lib/dates'
import { STATUSES, type Feature, type Ref, type Solution, type SolutionStatus, type Task } from '../lib/types'
import { solutionStatusLabel } from '../components/ui'

type TextField = 'quickNote' | 'problem' | 'requirements' | 'solution' | 'rationale' | 'edgeCases'
type Draft = Pick<Solution, 'title' | 'status' | TextField>
const KEYS: (keyof Draft)[] = ['title', 'status', 'quickNote', 'problem', 'requirements', 'solution', 'rationale', 'edgeCases']
const toDraft = (s: Solution): Draft => ({
  title: s.title, status: s.status, quickNote: s.quickNote ?? '', problem: s.problem ?? '', requirements: s.requirements ?? '',
  solution: s.solution ?? '', rationale: s.rationale ?? '', edgeCases: s.edgeCases ?? '',
})
const GROUPS: { title: string; fields: [TextField, string][] }[] = [
  { title: 'Problem and requirements', fields: [['problem', 'Problem / objective'], ['requirements', 'Requirements']] },
  { title: 'Solution and rationale', fields: [['solution', 'UX solution'], ['rationale', 'Design decisions and rationale']] },
  { title: 'Edge cases', fields: [['edgeCases', 'Edge cases']] },
]

function Links({ wid, s, readOnly }: { wid: string; s: Solution; readOnly: boolean }) {
  const [url, setUrl] = useState('')
  const [type, setType] = useState<Ref['type']>('figma')
  const [err, setErr] = useState('')
  const { toast } = useFeedback()
  const refs = s.refs ?? []
  const save = (next: Ref[], msg: string) => updateItem(wid, 'solutions', s.id, { refs: next }).then(() => toast(msg)).catch((e) => toast(`Not saved: ${e.message}`, 'error'))
  function add() {
    const u = url.trim()
    if (!/^https?:\/\//i.test(u)) return setErr('Links must start with http:// or https://')
    setErr(''); setUrl('')
    save([...refs, { type, label: type, url: u }], 'Link added')
  }
  return (
    <section className="card">
      <h3 style={{ marginBottom: 16 }}>Links</h3>
      {refs.length === 0 && readOnly && <p className="meta">No links.</p>}
      <ul className="links">
        {refs.map((r, i) => (
          <li key={i}>
            <span className="tag">{r.type}</span>
            <a href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a>
            {!readOnly && <IconButton label={`Remove link ${r.url}`} onClick={() => save(refs.filter((_, j) => j !== i), 'Link removed')}><X /></IconButton>}
          </li>
        ))}
      </ul>
      {!readOnly && (
        <>
          <div className="row">
            <select className="select" style={{ width: 140 }} aria-label="Link type" value={type} onChange={(e) => setType(e.target.value as Ref['type'])}>
              {['figma', 'ado', 'prototype', 'document', 'other'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <input className="input grow" aria-label="Link address" value={url} placeholder="https://" onChange={(e) => { setUrl(e.target.value); setErr('') }}
              onKeyDown={(e) => e.key === 'Enter' && add()} />
            <Button onClick={add}><Plus />Add link</Button>
          </div>
          {err && <p className="error" role="alert">{err}</p>}
        </>
      )}
    </section>
  )
}

export default function SolutionPage() {
  const { wid, fid, sid } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const owner = Boolean(user && user.uid === wid)
  const { toast, confirm } = useFeedback()
  const solQ = useDocById<Solution>(wid, 'solutions', sid)
  const featQ = useDocById<Feature>(wid, 'features', fid)
  const taskQ = useDocs<Task>(owner ? wid : undefined, 'tasks', [['solutionId', sid ?? '']])
  const allFeatQ = useDocs<Feature>(owner ? wid : undefined, 'features')
  const s = solQ.item
  const [moving, setMoving] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  if (solQ.loading || featQ.loading) return <p className="muted">Loading…</p>
  if (!s) return <div className="list"><EmptyState title="Solution not found" text="It may be private or deleted." /></div>

  const saved = toDraft(s)
  const d = draft ?? saved
  const dirty = KEYS.some((k) => d[k] !== saved[k])
  const set = (k: keyof Draft, v: string) => { setDraft({ ...d, [k]: v }); setErr('') }
  const f = featQ.item

  async function save() {
    if (!d.title.trim()) return setErr('Solution title is required.')
    setSaving(true)
    try {
      await updateItem(wid!, 'solutions', s!.id, { ...d, title: d.title.trim() })
      setDraft(null)
      toast('Solution saved')
    } catch (e) { toast(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
    setSaving(false)
  }
  async function remove() {
    const ok = await confirm({
      title: 'Delete this solution?',
      body: `“${s!.title}” will be permanently deleted. Its to-dos are kept on the feature but will no longer be linked to this solution. This cannot be undone.`,
      confirmLabel: 'Delete solution', destructive: true,
    })
    if (!ok) return
    try { await deleteSolution(wid!, s!.id, taskQ.items.map((t) => t.id)); toast('Solution deleted'); nav(`/w/${wid}/feature/${fid}`) }
    catch (e) { toast(`Not deleted: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
  }

  const moveGroups = (() => {
    const by = new Map<string, { value: string; label: string }[]>()
    for (const x of allFeatQ.items) {
      if (x.id === s.featureId) continue
      by.set(x.productName, [...(by.get(x.productName) ?? []), { value: x.id, label: x.name }])
    }
    return [...by.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([label, options]) => ({ label, options: options.sort((a, b) => a.label.localeCompare(b.label)) }))
  })()
  async function doMove(targetId: string) {
    const target = allFeatQ.items.find((x) => x.id === targetId)!
    await moveSolution(wid!, s!, target, taskQ.items.map((t) => t.id))
    toast(`Moved to ${target.productName} › ${target.name}`)
    setMoving(false)
    nav(`/w/${wid}/feature/${target.id}/solution/${s!.id}`)
  }

  const crumbs = owner
    ? [{ label: 'Products', to: '/products' }, ...(f ? [{ label: f.productName, to: `/products/${f.productId}` }, { label: f.name, to: `/w/${wid}/feature/${fid}` }] : []), { label: s.title }]
    : [...(f ? [{ label: f.productName }, { label: f.name, to: `/w/${wid}/feature/${fid}` }] : []), { label: s.title }]

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <PageHeader title={s.title} subtitle={!owner ? 'You are viewing this read-only.' : undefined}
        actions={<>
          <StatusBadge status={s.status} />
          {owner && <Menu label="More solution actions">{(close) => (<>
            <MenuItem onClick={() => { close(); setMoving(true) }}><FolderInput aria-hidden />Move to another feature</MenuItem>
            <MenuItem danger onClick={() => { close(); remove() }}><Trash2 aria-hidden />Delete solution</MenuItem>
          </>)}</Menu>}
        </>} />

      <div className="stack">
        <section className="card">
          <h3 style={{ marginBottom: 16 }}>Summary</h3>
          {owner ? (
            <div className="form">
              <Field label="Solution title" error={err}><input className="input" value={d.title} aria-invalid={Boolean(err)} onChange={(e) => set('title', e.target.value)} /></Field>
              <Field label="Status">
                <select className="select" value={d.status} onChange={(e) => set('status', e.target.value as SolutionStatus)}>
                  {STATUSES.map((x) => <option key={x} value={x}>{solutionStatusLabel(x)}</option>)}
                </select>
              </Field>
              <Field label="Brief description" optional><textarea className="textarea" value={d.quickNote} onChange={(e) => set('quickNote', e.target.value)} /></Field>
            </div>
          ) : s.quickNote ? <p className="pre">{s.quickNote}</p> : <p className="meta">No description.</p>}
        </section>

        {GROUPS.map((g) => {
          if (!owner && g.fields.every(([k]) => !s[k])) return null
          return (
            <section className="card" key={g.title}>
              <h3 style={{ marginBottom: 16 }}>{g.title}</h3>
              {owner ? (
                <div className="form">{g.fields.map(([k, l]) => <Field key={k} label={l} optional><textarea className="textarea" value={d[k]} onChange={(e) => set(k, e.target.value)} /></Field>)}</div>
              ) : g.fields.map(([k, l]) => s[k] ? <div className="field-read" key={k}><h4>{l}</h4><p className="pre">{s[k]}</p></div> : null)}
            </section>
          )
        })}

        <Links wid={wid!} s={s} readOnly={!owner} />

        {owner && (
          <section>
            <h3 style={{ marginBottom: 16 }}>To-dos for this solution</h3>
            <QuickAddTask wid={wid!} featureId={s.featureId} solutionId={s.id} date={todayStr()} />
            {taskQ.items.length > 0 && <div className="list" style={{ marginTop: 16 }}>{taskQ.items.map((t) => <TaskRow key={t.id} wid={wid!} task={t} />)}</div>}
          </section>
        )}
      </div>

      {moving && (
        <MoveDialog title="Move solution" body={`Choose the feature to move “${s.title}” to. Its to-dos move with it.`} label="Move to feature"
          confirmLabel="Move solution" groups={moveGroups} onClose={() => setMoving(false)} onConfirm={doMove}
          warn={(id) => {
            const t = allFeatQ.items.find((x) => x.id === id)
            if (!t || t.visibility === s.visibility) return undefined
            return t.visibility === 'public' ? 'That feature is public, so this solution will become readable by anyone with the link.' : 'That feature is private, so this solution will become private.'
          }} />
      )}
      {owner && (
        <div className="savebar row">
          <Button variant="primary" disabled={!dirty} loading={saving} onClick={save}>{saving ? 'Saving' : 'Save changes'}</Button>
          {dirty && <Button onClick={() => { setDraft(null); setErr('') }}>Discard changes</Button>}
          {dirty ? <span className="meta">You have unsaved changes</span> : <span className="meta">All changes saved</span>}
        </div>
      )}
    </>
  )
}
