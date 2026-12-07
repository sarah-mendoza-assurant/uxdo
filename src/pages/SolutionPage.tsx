import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Archive, ExternalLink, FolderInput, Link2, Plus, Unlink, X } from 'lucide-react'
import { NotesTimeline } from '../components/NotesTimeline'
import { QuickAddTask, TaskRow } from '../components/TaskList'
import {
  Breadcrumbs, Button, EmptyState, Field, IconButton, Menu, MenuItem, MoveDialog, PageHeader, StatusBadge, solutionStatusLabel, useFeedback,
} from '../components/ui'
import { useAuth } from '../lib/auth'
import { archiveSolution, moveSolution, restoreSolution, updateItem, useDocById, useDocs } from '../lib/data'
import { shortDate, todayStr } from '../lib/dates'
import { ItemIcon } from '../lib/icons'
import { STATUSES, type Feature, type Ref, type Solution, type SolutionStatus, type Task } from '../lib/types'

type TextField = 'quickNote' | 'problem' | 'requirements' | 'solution' | 'rationale' | 'edgeCases'
type Draft = Pick<Solution, 'title' | 'status' | 'section' | TextField>
const KEYS: (keyof Draft)[] = ['title', 'status', 'section', 'quickNote', 'problem', 'requirements', 'solution', 'rationale', 'edgeCases']
const toDraft = (s: Solution): Draft => ({
  title: s.title, status: s.status, section: s.section || 'General', quickNote: s.quickNote ?? '', problem: s.problem ?? '', requirements: s.requirements ?? '',
  solution: s.solution ?? '', rationale: s.rationale ?? '', edgeCases: s.edgeCases ?? '',
})
const DOC_FIELDS: [TextField, string][] = [['problem', 'Problem / objective'], ['requirements', 'Requirements'], ['rationale', 'Design decisions and rationale'], ['edgeCases', 'Edge cases']]
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }

function References({ wid, s, readOnly }: { wid: string; s: Solution; readOnly: boolean }) {
  const [adding, setAdding] = useState(false)
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [type, setType] = useState<Ref['type']>('figma')
  const [err, setErr] = useState('')
  const { toast } = useFeedback()
  const refs = s.refs ?? []
  const save = (next: Ref[], msg: string) => updateItem(wid, 'solutions', s.id, { refs: next }).then(() => toast(msg)).catch((e) => toast(`Not saved: ${e.message}`, 'error'))
  function add() {
    const u = url.trim()
    if (!/^https?:\/\//i.test(u)) return setErr('Links must start with http:// or https://')
    save([...refs, { type, label: title.trim(), url: u }], 'Link added')
    setUrl(''); setTitle(''); setErr(''); setAdding(false)
  }
  return (
    <section className="card compact">
      <div className="section-head" style={{ marginBottom: 8 }}>
        <h3>Design and references</h3>
        {!readOnly && !adding && <Button small variant="ghost" onClick={() => setAdding(true)}><Plus />Add link</Button>}
      </div>
      {refs.length === 0 && !adding && <p className="meta">{readOnly ? 'No links.' : 'Add Figma, ADO, prototype or document links.'}</p>}
      <ul className="refs">
        {refs.map((r, i) => (
          <li key={i}>
            <span className="grow">
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="ref-title">{r.label || host(r.url)}<ExternalLink aria-hidden /><span className="sr-only"> (opens in a new tab)</span></a>
              <span className="meta" style={{ display: 'block' }}>{r.type} · {host(r.url)}</span>
            </span>
            {!readOnly && <IconButton label={`Remove link ${r.label || r.url}`} onClick={() => save(refs.filter((_, j) => j !== i), 'Link removed')}><X /></IconButton>}
          </li>
        ))}
      </ul>
      {!readOnly && adding && (
        <div className="form" style={{ marginTop: 16 }}>
          <Field label="Type"><select className="select" value={type} onChange={(e) => setType(e.target.value as Ref['type'])}>{['figma', 'ado', 'prototype', 'document', 'other'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Name" optional><input className="input" value={title} placeholder="Closing details, final design" onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Link address" error={err}><input className="input" value={url} placeholder="https://" onChange={(e) => { setUrl(e.target.value); setErr('') }} onKeyDown={(e) => e.key === 'Enter' && add()} /></Field>
          <div className="row end"><Button onClick={() => { setAdding(false); setErr('') }}>Cancel</Button><Button variant="primary" onClick={add}>Add link</Button></div>
        </div>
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
  const allSolQ = useDocs<Solution>(owner ? wid : undefined, 'solutions')
  const s = solQ.item
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [dialog, setDialog] = useState<'move' | 'link' | null>(null)

  const categories = useMemo(() => [...new Set(['General', 'Micro copy', ...allSolQ.items.map((x) => x.section || 'General')])].sort(), [allSolQ.items])
  const featById = useMemo(() => new Map(allFeatQ.items.map((f) => [f.id, f])), [allFeatQ.items])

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
      await updateItem(wid!, 'solutions', s!.id, { ...d, title: d.title.trim(), section: d.section.trim() || 'General' })
      setDraft(null); toast('Solution saved')
    } catch (e) { toast(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
    setSaving(false)
  }
  async function remove() {
    const ok = await confirm({
      title: 'Archive this solution?',
      body: `“${s!.title}” (with its notes and files) will move to the Archive. It will be hidden and no longer shared publicly. Its to-dos stay where they are. You can restore it, or delete it permanently, from the Archive.`,
      confirmLabel: 'Archive solution',
    })
    if (!ok) return
    try { await archiveSolution(wid!, s!); toast('Solution archived'); nav(`/w/${wid}/feature/${fid}`) }
    catch (e) { toast(`Not archived: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
  }
  async function doMove(targetId: string) {
    const target = allFeatQ.items.find((x) => x.id === targetId)!
    await moveSolution(wid!, s!, target, taskQ.items.map((t) => t.id))
    toast(`Moved to ${target.productName} › ${target.name}`); setDialog(null)
    nav(`/w/${wid}/feature/${target.id}/solution/${s!.id}`)
  }
  const grouped = (items: { value: string; label: string; group: string }[]) => {
    const by = new Map<string, { value: string; label: string }[]>()
    for (const i of items) by.set(i.group, [...(by.get(i.group) ?? []), { value: i.value, label: i.label }])
    return [...by.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([label, options]) => ({ label, options }))
  }
  const moveGroups = grouped(allFeatQ.items.filter((x) => x.id !== s.featureId && !x.archived).map((x) => ({ value: x.id, label: x.name, group: x.productName })))
  const related = (s.relatedIds ?? []).map((id) => allSolQ.items.find((x) => x.id === id)).filter((x): x is Solution => Boolean(x) && !x!.archived)
  const linkGroups = grouped(allSolQ.items.filter((x) => x.id !== s.id && !x.archived && !(s.relatedIds ?? []).includes(x.id))
    .map((x) => ({ value: x.id, label: x.title, group: `${featById.get(x.featureId)?.productName ?? ''} › ${featById.get(x.featureId)?.name ?? ''}` })))
  const setRelated = (ids: string[], msg: string) => updateItem(wid!, 'solutions', s.id, { relatedIds: ids }).then(() => toast(msg)).catch((e) => toast(`Not saved: ${e.message}`, 'error'))

  const crumbs = owner
    ? [{ label: 'Products', to: '/products' }, ...(f ? [{ label: f.productName, to: `/products/${f.productId}` }, { label: f.name, to: `/w/${wid}/feature/${fid}` }] : []), { label: 'UX solutions' }]
    : [...(f ? [{ label: f.productName }, { label: f.name, to: `/w/${wid}/feature/${fid}` }] : []), { label: 'UX solutions' }]

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <PageHeader title={s.title}
        subtitle={<span className="meta-row"><StatusBadge status={s.status} /><span className="meta-item"><ItemIcon kind="solution" section={s.section} />{s.section || 'General'}</span><span>Last updated {shortDate(new Date(s.updatedAt).toISOString().slice(0, 10))}</span>{!owner && <span>Read-only</span>}</span>}
        actions={owner && <Menu label="More solution actions">{(close) => (<>
          <MenuItem onClick={() => { close(); setDialog('move') }}><FolderInput aria-hidden />Move to another feature</MenuItem>
          <MenuItem onClick={() => { close(); remove() }}><Archive aria-hidden />Archive solution</MenuItem>
        </>)}</Menu>} />

      {s.archived && owner && (
        <div className="banner" role="note"><span className="grow">This solution is archived. It is hidden and not shared.</span>
          <Button small onClick={() => (f?.archived ? toast('Restore its feature first, from the Archive.', 'error') : restoreSolution(wid!, s).then(() => toast('Solution restored')).catch((e) => toast(`Not restored: ${e.message}`, 'error')))}>Restore</Button></div>
      )}
      <div className="sol-grid">
        <div className="stack">
          <section className="card">
            <h3 style={{ marginBottom: 16 }}>UX solution</h3>
            {owner ? (
              <div className="form">
                <Field label="Solution title" error={err}><input className="input" value={d.title} aria-invalid={Boolean(err)} onChange={(e) => set('title', e.target.value)} /></Field>
                <Field label="Brief description" optional><textarea className="textarea" style={{ minHeight: 72 }} value={d.quickNote} onChange={(e) => set('quickNote', e.target.value)} /></Field>
                <Field label="UX solution" optional><textarea className="textarea" style={{ minHeight: 140 }} value={d.solution} placeholder="Describe the solution" onChange={(e) => set('solution', e.target.value)} /></Field>
              </div>
            ) : (<div className="stack">
              {s.quickNote && <p className="pre meta" style={{ fontSize: 14 }}>{s.quickNote}</p>}
              {s.solution ? <p className="pre">{s.solution}</p> : <p className="meta">No solution written yet.</p>}
            </div>)}
          </section>

          {(owner || DOC_FIELDS.some(([k]) => s[k])) && (
            <section className="card">
              <h3 style={{ marginBottom: 16 }}>Documentation</h3>
              {owner ? (
                <div className="form">{DOC_FIELDS.map(([k, l]) => <Field key={k} label={l} optional><textarea className="textarea" value={d[k]} onChange={(e) => set(k, e.target.value)} /></Field>)}</div>
              ) : DOC_FIELDS.map(([k, l]) => s[k] ? <div className="field-read" key={k} style={{ marginBottom: 16 }}><h4>{l}</h4><p className="pre">{s[k]}</p></div> : null)}
            </section>
          )}

          <NotesTimeline wid={wid!} s={s} readOnly={!owner} />
        </div>

        <aside className="stack side">
          <section className="card compact">
            <h3 style={{ marginBottom: 16 }}>Details</h3>
            <dl className="details">
              <dt>Status</dt>
              <dd>{owner ? <select className="select" style={{ minWidth: 0, width: '100%' }} aria-label="Status" value={d.status} onChange={(e) => set('status', e.target.value as SolutionStatus)}>
                {STATUSES.map((x) => <option key={x} value={x}>{solutionStatusLabel(x)}</option>)}</select> : <StatusBadge status={s.status} />}</dd>
              <dt>Category</dt>
              <dd>{owner ? <>
                <input className="input" list="categories" aria-label="Category" value={d.section} placeholder="Choose or type a category" onChange={(e) => set('section', e.target.value)} />
                <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist></> : s.section || 'General'}</dd>
              {f && <><dt>Feature</dt><dd><Link to={`/w/${wid}/feature/${f.id}`}>{f.name}</Link></dd>
                <dt>Product</dt><dd>{owner ? <Link to={`/products/${f.productId}`}>{f.productName}</Link> : f.productName}</dd></>}
            </dl>
          </section>

          <References wid={wid!} s={s} readOnly={!owner} />

          {owner && (
            <section className="card compact">
              <div className="section-head" style={{ marginBottom: 8 }}>
                <h3>Related solutions</h3>
                <Button small variant="ghost" onClick={() => setDialog('link')}><Link2 />Link solution</Button>
              </div>
              {related.length === 0 ? <p className="meta">Link solutions that depend on or relate to this one.</p> : (
                <ul className="refs">
                  {related.map((r) => (
                    <li key={r.id}>
                      <span className="grow">
                        <Link to={`/w/${wid}/feature/${r.featureId}/solution/${r.id}`} className="ref-title">{r.title}</Link>
                        <span className="meta" style={{ display: 'block' }}>{featById.get(r.featureId)?.name}</span>
                      </span>
                      <StatusBadge status={r.status} />
                      <Menu label={`Actions for related solution: ${r.title}`}>
                        {(close) => <MenuItem onClick={() => { close(); setRelated((s.relatedIds ?? []).filter((x) => x !== r.id), 'Solution unlinked') }}><Unlink aria-hidden />Unlink</MenuItem>}
                      </Menu>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {owner && (
            <section className="card compact">
              <h3 style={{ marginBottom: 16 }}>To-dos</h3>
              <QuickAddTask wid={wid!} featureId={s.featureId} solutionId={s.id} date={todayStr()} />
              {taskQ.items.length > 0 && <div className="list" style={{ marginTop: 16 }}>{taskQ.items.map((t) => <TaskRow key={t.id} wid={wid!} task={t} />)}</div>}
            </section>
          )}
        </aside>
      </div>

      {dialog === 'move' && (
        <MoveDialog title="Move solution" body={`Choose the feature to move “${s.title}” to. Its notes and to-dos move with it.`} label="Move to feature"
          confirmLabel="Move solution" groups={moveGroups} onClose={() => setDialog(null)} onConfirm={doMove}
          warn={(id) => {
            const t = allFeatQ.items.find((x) => x.id === id)
            if (!t || t.visibility === s.visibility) return undefined
            return t.visibility === 'public' ? 'That feature is public, so this solution will become readable by anyone with the link. Notes stay private.' : 'That feature is private, so this solution will become private.'
          }} />
      )}
      {dialog === 'link' && (
        <MoveDialog title="Link a solution" body="Choose a solution that relates to this one." label="Solution" confirmLabel="Link solution" groups={linkGroups} onClose={() => setDialog(null)}
          onConfirm={async (id) => { await setRelated([...(s.relatedIds ?? []), id], 'Solution linked'); setDialog(null) }} />
      )}

      {owner && (
        <div className="savebar row">
          <Button variant="primary" disabled={!dirty} loading={saving} onClick={save}>{saving ? 'Saving' : 'Save changes'}</Button>
          {dirty && <Button onClick={() => { setDraft(null); setErr('') }}>Discard changes</Button>}
          <span className="meta">{dirty ? 'You have unsaved changes' : 'All changes saved'}</span>
        </div>
      )}
    </>
  )
}
