import { useState } from 'react'
import { addItem, removeItem, updateItem } from '../lib/data'
import { todayStr } from '../lib/dates'
import { STATUSES, type Ref, type Solution, type SolutionStatus, type Task } from '../lib/types'
import { QuickAddTask, TaskRow } from './TaskList'

type TextField = 'quickNote' | 'problem' | 'requirements' | 'solution' | 'rationale' | 'edgeCases'
const FIELDS: [TextField, string][] = [
  ['problem', 'Problem / objective'],
  ['requirements', 'Requirements'],
  ['solution', 'UX solution'],
  ['rationale', 'Design decisions & rationale'],
  ['edgeCases', 'Edge cases'],
]

function Field({ wid, s, name, label, readOnly }: { wid: string; s: Solution; name: TextField; label: string; readOnly: boolean }) {
  const [v, setV] = useState(s[name] ?? '')
  if (readOnly) return v ? <div className="field"><h4>{label}</h4><p className="pre">{v}</p></div> : null
  return (
    <label className="field">
      <h4>{label}</h4>
      <textarea
        rows={3}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => v !== (s[name] ?? '') && updateItem(wid, 'solutions', s.id, { [name]: v })}
      />
    </label>
  )
}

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
  const preview = (s.problem || s.quickNote || '').slice(0, 120)
  const mine = tasks.filter((t) => t.solutionId === s.id)
  const [title, setTitle] = useState(s.title)
  return (
    <details className="solution">
      <summary>
        <span className="s-title">{s.title}</span>
        <span className={`badge ${s.status}`}>{s.status}</span>
        {preview && <span className="preview">{preview}</span>}
      </summary>
      <div className="s-body">
        {!readOnly && (
          <div className="row">
            <input className="grow" value={title} aria-label="Solution title" onChange={(e) => setTitle(e.target.value)}
              onBlur={() => title.trim() && title !== s.title && updateItem(wid, 'solutions', s.id, { title: title.trim() })} />
            <select value={s.status} aria-label="Status"
              onChange={(e) => updateItem(wid, 'solutions', s.id, { status: e.target.value as SolutionStatus })}>
              {STATUSES.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
        )}
        <Field wid={wid} s={s} name="quickNote" label="Quick note" readOnly={readOnly} />
        {FIELDS.map(([n, l]) => <Field key={n} wid={wid} s={s} name={n} label={l} readOnly={readOnly} />)}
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

export async function createSolution(wid: string, featureId: string, visibility: Solution['visibility'], title: string, section: string) {
  return addItem(wid, 'solutions', {
    featureId, visibility, section: section || 'General', title, quickNote: '', problem: '', requirements: '',
    solution: '', rationale: '', edgeCases: '', status: 'proposed', refs: [],
  })
}
