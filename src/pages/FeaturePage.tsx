import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { QuickAddTask, TaskRow } from '../components/TaskList'
import { createSolution, SolutionRow } from '../components/SolutionRow'
import { useAuth } from '../lib/auth'
import { deleteFeature, setFeatureVisibility, updateItem, useDocById, useDocs } from '../lib/data'
import type { Feature, Solution, Task } from '../lib/types'

export default function FeaturePage() {
  const { wid, fid } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const owner = Boolean(user && user.uid === wid)
  const featQ = useDocById<Feature>(wid, 'features', fid)
  // Visitors may only query public solutions (the database rules require it).
  const solQ = useDocs<Solution>(wid, 'solutions', owner ? [['featureId', fid ?? '']] : [['featureId', fid ?? ''], ['visibility', 'public']])
  const taskQ = useDocs<Task>(owner ? wid : undefined, 'tasks', [['featureId', fid ?? '']])
  const [title, setTitle] = useState('')
  const [brief, setBrief] = useState('')
  const f = featQ.item

  if (featQ.loading) return <p className="muted">Loading…</p>
  if (!f) return (
    <section>
      <p className="empty">{featQ.error ? 'This page is private or unavailable.' : 'Feature not found, or it is private.'}</p>
      {!user && <p className="muted">If this is yours, sign in from the top right.</p>}
    </section>
  )

  const sections = [...new Set(solQ.items.map((s) => s.section || 'General'))].sort()
  const looseTasks = taskQ.items.filter((t) => !t.solutionId)
  const add = async () => {
    if (!title.trim() || !wid || !fid) return
    await createSolution(wid, fid, f.visibility, title.trim(), 'General', brief.trim())
    setTitle('')
    setBrief('')
  }

  return (
    <section>
      <p className="muted"><Link to={owner ? '/products' : '/'}>{f.productName}</Link> ›</p>
      <div className="row between">
        <h1>{f.name}</h1>
        <span className="badge">{f.visibility === 'public' ? 'Public, read-only for visitors' : 'Private'}</span>
      </div>
      {!owner && <p className="muted">You are viewing this read-only.</p>}
      {owner ? (
        <textarea className="summary" rows={2} defaultValue={f.summary} placeholder="Short overview of this feature"
          onBlur={(e) => e.target.value !== f.summary && updateItem(wid!, 'features', f.id, { summary: e.target.value })} />
      ) : f.summary && <p className="pre">{f.summary}</p>}

      {owner && (
        <div className="row">
          <button onClick={() => {
            const next = f.visibility === 'public' ? 'private' : 'public'
            const msg = next === 'public'
              ? 'Make this feature and all its solutions readable by anyone on the internet? Check that nothing confidential is in it.'
              : 'Make this feature private again?'
            if (confirm(msg)) setFeatureVisibility(wid!, f, next, solQ.items)
          }}>{f.visibility === 'public' ? 'Make private' : 'Make public'}</button>
          {f.visibility === 'public' && (
            <button onClick={() => navigator.clipboard.writeText(location.href).then(() => alert('Link copied'))}>Copy share link</button>
          )}
        </div>
      )}
      {(solQ.error || taskQ.error) && <p className="error">{solQ.error || taskQ.error}</p>}

      <h2>UX solutions</h2>
      {owner && (
        <div className="newsol">
          <div className="row">
            <input className="grow" value={title} aria-label="Solution title" placeholder="Solution title" onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()} />
          </div>
          <div className="row">
            <input className="grow" value={brief} aria-label="Brief description" placeholder="Brief description (what problem it solves, in a line)" onChange={(e) => setBrief(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()} />
            <button className="primary" onClick={add}>Add solution</button>
          </div>
        </div>
      )}
      {solQ.loading && <p className="muted">Loading…</p>}
      {!solQ.loading && solQ.items.length === 0 && <p className="empty">{owner ? 'No solutions yet. Add the first one above; a title is enough.' : 'No public solutions yet.'}</p>}
      {sections.map((sec) => (
        <div key={sec}>
          {!(sections.length === 1 && sec === 'General') && <h3>{sec}</h3>}
          {solQ.items.filter((s) => (s.section || 'General') === sec).sort((a, b) => b.updatedAt - a.updatedAt)
            .map((s) => <SolutionRow key={s.id} wid={wid!} s={s} tasks={taskQ.items} readOnly={!owner} />)}
        </div>
      ))}

      {owner && (
        <>
          <h2>To-dos for this feature</h2>
          <ul className="tasks">{looseTasks.map((t) => <TaskRow key={t.id} wid={wid!} task={t} />)}</ul>
          <QuickAddTask wid={wid!} featureId={f.id} />
          <p className="actions">
            <button className="danger" onClick={async () => {
              if (!confirm(`Delete "${f.name}" and all its solutions? This cannot be undone.`)) return
              await deleteFeature(wid!, f.id, solQ.items, taskQ.items.map((t) => t.id))
              nav('/products')
            }}>Delete feature</button>
          </p>
        </>
      )}
    </section>
  )
}
