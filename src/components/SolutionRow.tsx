import { useState } from 'react'
import { addItem, removeItem, updateItem } from '../lib/data'
import { todayStr } from '../lib/dates'
import { STATUSES, type Ref, type Solution, type SolutionStatus, type Task } from '../lib/types'
import { QuickAddTask, TaskRow } from './TaskList'

type TextField = 'quickNote' | 'problem' | 'requirements' | 'solution' | 'rationale' | 'edgeCases'
const FIELDS: [TextField, string][] = [
  ['quickNote', 'Brief description / quick note'],
  ['problem', 'Problem / objective'],
  ['requirements', 'Requirements'],
  ['solution', 'UX solution'],
  ['rationale', 'Design decisions & rationale'],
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
  const refs = s.refs ?? []
  function add() {
    const u = url.trim()
    if (!/^https?:\/\//i.test(u)) return alert('Links must start with http:// or https://')
    updateItem(wid, 'solutions', s.id, { refs: [...refs, { type, label: type, url: u }] })
    setUrl('')
  }
  return (
    <div className="field">
      <h4>Links</h4>
      <ul className="links">
        {refs.map((r, i) => (
          <li key={i}>
            <span className="chip">{r.type}</span>
            <a href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a>
            {!readOnly && (
              <button className="icon" aria-label="Remove link"
                onClick={() => updateItem(wid, 'solutions', s.id, { refs: refs.filter((_, j) => j !== i) })}>✕</button>
            )}
          </li>
        ))}
        {refs.length === 0 && readOnly && <li className="muted">No links.</li>}
      </ul>
      {!readOnly && (
        <div className="row">
          <select value={type} onChange={(e) => setType(e.target.value as Ref['type'])}>
            {['figma', 'ado', 'prototype', 'document', 'other'].map((t) => <option key={t}>{t}</option>)}
          </select>
          <input value={url} placeholder="Paste a link" onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button onClick={add}>Add</button>
        </div>
      )}
    </div>
  )
}

export function SolutionRow({ wid, s, tasks, readOnly }: { wid: string; s: Solution; tasks: Task[]; readOnly: boolean }) {
  const preview = (s.quickNote || s.problem || '').slice(0, 120)
  const mine = tasks.filter((t) => t.solutionId === s.id)
  const saved = toDraft(s)
  const [draft, setDraft] = useState<Draft>(saved)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const dirty = KEYS.some((k) => draft[k] !== saved[k])
  const set = (k: keyof Draft, v: string) => { setDraft({ ...draft, [k]: v }); setMsg(null) }

  async function save() {
    if (!draft.title.trim()) return setMsg({ kind: 'err', text: 'Title cannot be empty.' })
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
        <span className="s-title">{s.title}</span>
        <span className={`badge ${s.status}`}>{s.status}</span>
        {!readOnly && <span className="muted hint">click to open and edit</span>}
        {preview && <span className="preview">{preview}</span>}
      </summary>
      <div className="s-body">
        {readOnly ? (
          FIELDS.map(([k, l]) => (s[k] ? <div className="field" key={k}><h4>{l}</h4><p className="pre">{s[k]}</p></div> : null))
        ) : (
          <>
            <div className="row">
              <label className="grow field"><h4>Title</h4>
                <input className="grow" value={draft.title} onChange={(e) => set('title', e.target.value)} />
              </label>
              <label className="field"><h4>Status</h4>
                <select value={draft.status} onChange={(e) => set('status', e.target.value as SolutionStatus)}>
                  {STATUSES.map((x) => <option key={x}>{x}</option>)}
                </select>
              </label>
            </div>
            {FIELDS.map(([k, l]) => (
              <label className="field" key={k}><h4>{l}</h4>
                <textarea rows={3} value={draft[k]} onChange={(e) => set(k, e.target.value)} />
              </label>
            ))}
            <div className="row savebar">
              <button className="primary" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : 'Save'}</button>
              {dirty && !msg && <span className="muted">Unsaved changes</span>}
              {msg && <span className={msg.kind === 'ok' ? 'ok' : 'error'}>{msg.text}</span>}
            </div>
          </>
        )}
        <Links wid={wid} s={s} readOnly={readOnly} />
        {!readOnly && (
          <div className="field">
            <h4>To-dos for this solution</h4>
            <ul className="tasks">{mine.map((t) => <TaskRow key={t.id} wid={wid} task={t} />)}</ul>
            <QuickAddTask wid={wid} featureId={s.featureId} solutionId={s.id} date={todayStr()} />
            <p className="actions">
              <button className="danger" onClick={() => confirm(`Delete "${s.title}"? This cannot be undone.`) && removeItem(wid, 'solutions', s.id)}>
                Delete solution
              </button>
            </p>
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
