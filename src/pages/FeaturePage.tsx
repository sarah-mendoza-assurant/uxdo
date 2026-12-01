import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, Globe, Link2, Lock, Plus, Trash2 } from 'lucide-react'
import { QuickAddTask, TaskRow } from '../components/TaskList'
import { createSolution, SolutionRow } from '../components/SolutionRow'
import { Button, Field, Menu } from '../components/ui'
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
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [brief, setBrief] = useState('')
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  const f = featQ.item

  if (featQ.loading) return <p className="muted">Loading…</p>
  if (!f) return (
    <div className="list"><div className="list-empty">
      <p>{featQ.error ? 'This page is private or unavailable.' : 'Feature not found, or it is private.'}</p>
      {!user && <p className="meta">If this is yours, sign in from the top right.</p>}
    </div></div>
  )

  const sections = [...new Set(solQ.items.map((s) => s.section || 'General'))].sort()
  const looseTasks = taskQ.items.filter((t) => !t.solutionId)
  async function add() {
    if (!title.trim() || !wid || !fid) return setErr('Solution title is required.')
    try {
      await createSolution(wid, fid, f!.visibility, title.trim(), 'General', brief.trim())
      setTitle(''); setBrief(''); setErr(''); setAdding(false)
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not add solution') }
  }
  function toggleVisibility() {
    const next = f!.visibility === 'public' ? 'private' : 'public'
    const msg = next === 'public'
      ? 'Make this feature and all its solutions readable by anyone on the internet? Check that nothing confidential is in it.'
      : 'Make this feature private again?'
    if (confirm(msg)) setFeatureVisibility(wid!, f!, next, solQ.items)
  }

  return (
    <>
      <div className="crumbs">
        {owner ? <><Link to="/products">Products</Link><ChevronRight aria-hidden /><Link to={`/products/${f.productId}`}>{f.productName}</Link></> : <span>{f.productName}</span>}
        <ChevronRight aria-hidden /><span>{f.name}</span>
      </div>
      <div className="page-head">
        <div>
          <h1>{f.name}</h1>
          {!owner && <p className="meta">You are viewing this read-only.</p>}
        </div>
        {owner && (
          <div className="row">
            <Button onClick={toggleVisibility} aria-label={`Visibility: ${f.visibility}. Click to change`}>
              {f.visibility === 'public' ? <Globe /> : <Lock />}{f.visibility === 'public' ? 'Public' : 'Private'}
            </Button>
            {f.visibility === 'public' && (
              <Button onClick={() => navigator.clipboard.writeText(location.href).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })}>
                <Link2 />{copied ? 'Link copied' : 'Copy share link'}
              </Button>
            )}
            <Menu label="More feature actions">
              {(close) => (
                <button className="danger" onClick={async () => {
                  close()
                  if (!confirm(`Delete "${f.name}" and all its solutions? This cannot be undone.`)) return
                  await deleteFeature(wid!, f.id, solQ.items, taskQ.items.map((t) => t.id))
                  nav(`/products/${f.productId}`)
                }}><Trash2 aria-hidden />Delete feature</button>
              )}
            </Menu>
          </div>
        )}
      </div>
      {(solQ.error || taskQ.error) && <p className="error">{solQ.error || taskQ.error}</p>}

      {(owner || f.summary) && (
        <div className="card compact">
          <h3 style={{ marginBottom: 8 }}>Overview</h3>
          {owner ? (
            <textarea className="textarea" defaultValue={f.summary} placeholder="Short overview of this feature" aria-label="Overview"
              onBlur={(e) => e.target.value !== f.summary && updateItem(wid!, 'features', f.id, { summary: e.target.value })} />
          ) : <p className="pre">{f.summary}</p>}
        </div>
      )}

      <section className="section">
        <div className="section-head">
          <h2>UX solutions<span className="count">{solQ.items.length}</span></h2>
          {owner && !adding && <Button variant="primary" onClick={() => setAdding(true)}><Plus />Add solution</Button>}
        </div>
        {owner && adding && (
          <form className="card form-card" style={{ marginBottom: 16 }} onSubmit={(e) => { e.preventDefault(); add() }}>
            <div className="form">
              <Field label="Solution title">
                <input className="input" autoFocus value={title} placeholder="A concise solution title" aria-invalid={Boolean(err)} onChange={(e) => { setTitle(e.target.value); setErr('') }} />
                {err && <span className="error">{err}</span>}
              </Field>
              <Field label="Brief description" optional>
                <textarea className="textarea" value={brief} placeholder="What problem this solution addresses, in a line or two" onChange={(e) => setBrief(e.target.value)} />
              </Field>
            </div>
            <div className="form-actions">
              <Button type="button" onClick={() => { setAdding(false); setErr('') }}>Cancel</Button>
              <Button type="submit" variant="primary">Add solution</Button>
            </div>
          </form>
        )}
        {solQ.loading ? <div className="list"><div className="list-empty">Loading…</div></div>
          : solQ.items.length === 0 ? <div className="list"><div className="list-empty">{owner ? 'No solutions yet. Add the first one; a title is enough.' : 'No public solutions yet.'}</div></div>
          : sections.map((sec) => (
            <div key={sec} style={{ marginTop: sections.length > 1 ? 16 : 0 }}>
              {!(sections.length === 1 && sec === 'General') && <h3 style={{ marginBottom: 8 }}>{sec}</h3>}
              <div className="list">
                {solQ.items.filter((s) => (s.section || 'General') === sec).sort((a, b) => b.updatedAt - a.updatedAt)
                  .map((s) => <SolutionRow key={s.id} wid={wid!} s={s} tasks={taskQ.items} readOnly={!owner} />)}
              </div>
            </div>
          ))}
      </section>

      {owner && (
        <section className="section">
          <div className="section-head"><h2>To-dos for this feature<span className="count">{looseTasks.length}</span></h2></div>
          <QuickAddTask wid={wid!} featureId={f.id} />
          {looseTasks.length > 0 && <div className="list" style={{ marginTop: 16 }}>{looseTasks.map((t) => <TaskRow key={t.id} wid={wid!} task={t} />)}</div>}
        </section>
      )}
    </>
  )
}
