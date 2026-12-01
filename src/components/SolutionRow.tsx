import { useState } from 'react'
import { ChevronRight, Plus, X } from 'lucide-react'
import { addItem, removeItem, updateItem } from '../lib/data'
import { todayStr } from '../lib/dates'
import { STATUSES, type Ref, type Solution, type SolutionStatus, type Task } from '../lib/types'
import { QuickAddTask, TaskRow } from './TaskList'
import { Button, Field, IconButton, StatusBadge } from './ui'

type TextField = 'quickNote' | 'problem' | 'requirements' | 'solution' | 'rationale' | 'edgeCases'
const FIELDS: [TextField, string][] = [
  ['quickNote', 'Brief description'],
  ['problem', 'Problem / objective'],
  ['requirements', 'Requirements'],
  ['solution', 'UX solution'],
  ['rationale', 'Design decisions and rationale'],
  ['edgeCases', 'Edge cases'],
]
const KEYS = ['title', 'status', ...FIELDS.map(([k]) => k)] as const

type Draft = Pick<Solution, 'title' | 'status' | TextField>
const toDraft = (s: Solution): Draft => ({
  title: s.title, status: s.status, quickNote: s.quickNote ?? '', problem: s.problem ?? '',
  requirements: s.requirements ?? '', solution: s.solution ?? '', rationale: s.rationale ?? '', edgeCases: s.edgeCases ?? '',
})

function Links({ wid, s, readOnly }: { wid: string; s: Solution; readOnly: boolean }) {
  const [url, setUrl] = useState('')
  const [type, setType] = useState<Ref['type']>('figma')
  const [err, setErr] = useState('')
  const refs = s.refs ?? []
  function add() {
    const u = url.trim()
    if (!/^https?:\/\//i.test(u)) return setErr('Links must start with http:// or https://')
    setErr('')
    updateItem(wid, 'solutions', s.id, { refs: [...refs, { type, label: type, url: u }] })
    setUrl('')
  }
  if (readOnly && refs.length === 0) return null
  return (
    <div>
      <h3 className="label-h">Links</h3>
      <ul className="links">
        {refs.map((r, i) => (
          <li key={i}>
            <span className="tag">{r.type}</span>
            <a href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a>
            {!readOnly && <IconButton label="Remove link" onClick={() => updateItem(wid, 'solutions', s.id, { refs: refs.filter((_, j) => j !== i) })}><X /></IconButton>}
          </li>
        ))}
      </ul>
      {!readOnly && (
        <>
          <div className="row">
            <select className="select" style={{ width: 130 }} aria-label="Link type" value={type} onChange={(e) => setType(e.target.value as Ref['type'])}>
              {['figma', 'ado', 'prototype', 'document', 'other'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <input className="input grow" aria-label="Link address" value={url} placeholder="https://" onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()} />
            <Button onClick={add}><Plus /> Add link</Button>
          </div>
          {err && <p className="error">{err}</p>}
        </>
      )}
    </div>
  )
}

export function SolutionRow({ wid, s, tasks, readOnly }: { wid: string; s: Solution; tasks: Task[]; readOnly: boolean }) {
  const preview = s.quickNote || s.problem || ''
  const mine = tasks.filter((t) => t.solutionId === s.id)
  const saved = toDraft(s)
  const [draft, setDraft] = useState<Draft>(saved)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const dirty = KEYS.some((k) => draft[k] !== saved[k])
  const set = (k: keyof Draft, v: string) => { setDraft({ ...draft, [k]: v }); setMsg(null) }

  async function save() {
    if (!draft.title.trim()) return setMsg({ kind: 'err', text: 'Title is required.' })
    setSaving(true)
    try {
      await updateItem(wid, 'solutions', s.id, { ...draft, title: draft.title.trim() })
      setMsg({ kind: 'ok', text: 'Saved to your database ✓' })
    } catch (e) {
      setMsg({ kind: 'err', text: `Not saved: ${e instanceof Error ? e.message : 'unknown error'}` })
    }
    setSaving(false)
  }

  return (
    <details className="solution">
      <summary>
        <span className="grow">
          <span className="title">{s.title}</span>
          {preview && <span className="sub">{preview.length > 140 ? preview.slice(0, 140) + '…' : preview}</span>}
        </span>
        <StatusBadge status={s.status} />
        <ChevronRight className="chev" aria-hidden />
      </summary>
      <div className="s-body">
        {readOnly ? (
          FIELDS.map(([k, l]) => (s[k] ? <div className="field-read" key={k}><h4>{l}</h4><p className="pre">{s[k]}</p></div> : null))
        ) : (
          <>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <div className="grow"><Field label="Title"><input className="input" value={draft.title} onChange={(e) => set('title', e.target.value)} /></Field></div>
              <div style={{ width: 170 }}>
                <Field label="Status">
                  <select className="select" value={draft.status} onChange={(e) => set('status', e.target.value as SolutionStatus)}>
                    {STATUSES.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </Field>
              </div>
            </div>
            {FIELDS.map(([k, l]) => (
              <Field key={k} label={l} optional><textarea className="textarea" value={draft[k]} onChange={(e) => set(k, e.target.value)} /></Field>
            ))}
            <div className="row savebar">
              <Button variant="primary" disabled={!dirty} loading={saving} onClick={save}>{saving ? 'Saving' : 'Save changes'}</Button>
              {dirty && !msg && <span className="meta">Unsaved changes</span>}
              {msg && <span className={msg.kind === 'ok' ? 'ok' : 'error'}>{msg.text}</span>}
            </div>
          </>
        )}
        <Links wid={wid} s={s} readOnly={readOnly} />
        {!readOnly && (
          <div>
            <h3 className="label-h">To-dos for this solution</h3>
            {mine.length > 0 && <div className="list" style={{ margin: '8px 0' }}>{mine.map((t) => <TaskRow key={t.id} wid={wid} task={t} />)}</div>}
            <div style={{ marginTop: 8 }}><QuickAddTask wid={wid} featureId={s.featureId} solutionId={s.id} date={todayStr()} /></div>
            <div className="row end" style={{ marginTop: 24 }}>
              <Button variant="danger" onClick={() => confirm(`Delete "${s.title}"? This cannot be undone.`) && removeItem(wid, 'solutions', s.id)}>Delete solution</Button>
            </div>
          </div>
        )}
      </div>
    </details>
  )
}

export async function createSolution(wid: string, featureId: string, visibility: Solution['visibility'], title: string, section: string, brief = '') {
  return addItem(wid, 'solutions', {
    featureId, visibility, section: section || 'General', title, quickNote: brief, problem: '', requirements: '',
    solution: '', rationale: '', edgeCases: '', status: 'proposed', refs: [],
  })
}
