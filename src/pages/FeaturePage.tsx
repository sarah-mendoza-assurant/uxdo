import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Archive, FolderInput, Globe, Link2, Lock, Pencil, Plus } from 'lucide-react'
import { QuickAddTask, TaskRow } from '../components/TaskList'
import { createSolution, SolutionListRow } from '../components/SolutionRow'
import { Breadcrumbs, Button, EmptyState, Field, Menu, MenuItem, MoveDialog, PageHeader, SectionHeader, useFeedback } from '../components/ui'
import { useAuth } from '../lib/auth'
import { archiveFeature, moveFeature, restoreFeature, setFeatureVisibility, updateItem, useDocById, useDocs } from '../lib/data'
import type { Feature, Product, Solution, Task } from '../lib/types'

export default function FeaturePage() {
  const { wid, fid } = useParams()
  const nav = useNavigate()
  const { user, isDemo } = useAuth()
  const { toast, confirm } = useFeedback()
  const owner = Boolean(user && user.uid === wid)
  const featQ = useDocById<Feature>(wid, 'features', fid)
  // Visitors may only query public solutions (the database rules require it).
  const solQ = useDocs<Solution>(wid, 'solutions', owner ? [['featureId', fid ?? '']] : [['featureId', fid ?? ''], ['visibility', 'public']])
  const taskQ = useDocs<Task>(owner ? wid : undefined, 'tasks', [['featureId', fid ?? '']])
  const prodQ = useDocs<Product>(owner ? wid : undefined, 'products')
  const [moving, setMoving] = useState(false)
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [brief, setBrief] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [stmt, setStmt] = useState('')
  const [savingStmt, setSavingStmt] = useState(false)
  const [copied, setCopied] = useState(false)
  const f = featQ.item
  const live = solQ.items.filter((x) => !x.archived)

  if (featQ.loading) return <p className="muted">Loading…</p>
  if (!f) return (
    <div className="list"><EmptyState title={featQ.error ? 'This page is private or unavailable' : 'Feature not found, or it is private'}
      text={!user ? 'If this is yours, sign in from the top right.' : undefined} /></div>
  )

  const sections = [...new Set(live.map((s) => s.section || 'General'))].sort()
  const looseTasks = taskQ.items.filter((t) => !t.solutionId)

  async function add() {
    if (busy) return
    if (!title.trim() || !wid || !fid) return setErr('Solution title is required.')
    setBusy(true)
    try {
      await createSolution(wid, fid, f!.visibility, title.trim(), 'General', brief.trim())
      toast('Solution added')
      setTitle(''); setBrief(''); setErr(''); setAdding(false)
    } catch (e) { toast(`Not added: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
    setBusy(false)
  }
  async function toggleVisibility() {
    if (f!.visibility === 'private') {
      const ok = await confirm({
        title: 'Make this feature public?',
        body: 'Anyone with the link can read this feature and all its solutions. They cannot edit. Your to-dos stay private. Check that nothing confidential is included.',
        confirmLabel: 'Make public',
      })
      if (!ok) return
    }
    const next = f!.visibility === 'public' ? 'private' : 'public'
    try { await setFeatureVisibility(wid!, f!, next, live); toast(next === 'public' ? 'Feature is now public' : 'Feature is now private') }
    catch (e) { toast(`Not changed: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
  }
  async function saveStmt() {
    setSavingStmt(true)
    try { await updateItem(wid!, 'features', f!.id, { summary: stmt.trim() }); setEditing(false); toast('Problem statement saved') }
    catch (e) { toast(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
    setSavingStmt(false)
  }
  async function doMove(productId: string) {
    const p = prodQ.items.find((x) => x.id === productId)!
    await moveFeature(wid!, f!, p.id, p.name)
    toast(`Moved to ${p.name}`)
    setMoving(false)
  }
  async function remove() {
    const n = live.length
    const ok = await confirm({
      title: 'Archive this feature?',
      body: `“${f!.name}” and its ${n} UX solution${n === 1 ? '' : 's'} (with their notes and files) will move to the Archive. They will be hidden and no longer shared publicly. To-dos stay where they are. You can restore them, or delete them permanently, from the Archive.`,
      confirmLabel: 'Archive feature',
    })
    if (!ok) return
    try { await archiveFeature(wid!, f!, solQ.items); toast('Feature archived'); nav(`/products/${f!.productId}`) }
    catch (e) { toast(`Not archived: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
  }

  return (
    <>
      <Breadcrumbs items={owner
        ? [{ label: 'Products', to: '/products' }, { label: f.productName, to: `/products/${f.productId}` }, { label: f.name }]
        : [{ label: f.productName }, { label: f.name }]} />
      <PageHeader title={f.name} subtitle={!owner ? 'You are viewing this read-only.' : undefined}
        actions={owner && <>
          <Button onClick={toggleVisibility} disabled={isDemo} title={isDemo ? 'Demo accounts cannot make features public' : undefined} aria-label={`Visibility: ${f.visibility}. ${isDemo ? 'Not available in demo mode' : 'Change'}`}>
            {f.visibility === 'public' ? <Globe /> : <Lock />}{f.visibility === 'public' ? 'Public' : 'Private'}
          </Button>
          {f.visibility === 'public' && (
            <Button onClick={() => navigator.clipboard.writeText(location.href).then(() => { setCopied(true); toast('Share link copied'); setTimeout(() => setCopied(false), 2000) })}>
              <Link2 />{copied ? 'Copied' : 'Copy share link'}
            </Button>
          )}
          <Menu label="More feature actions">{(close) => (<>
            <MenuItem onClick={() => { close(); setMoving(true) }}><FolderInput aria-hidden />Move to another product</MenuItem>
            <MenuItem onClick={() => { close(); remove() }}><Archive aria-hidden />Archive feature</MenuItem>
          </>)}</Menu>
        </>} />
      {moving && (
        <MoveDialog title="Move feature" body={`Choose the product to move “${f.name}” to. Its solutions and to-dos move with it.`} label="Move to product"
          confirmLabel="Move feature" onClose={() => setMoving(false)} onConfirm={doMove}
          groups={[{ label: 'Products', options: prodQ.items.filter((p) => p.id !== f.productId).sort((a, b) => a.name.localeCompare(b.name)).map((p) => ({ value: p.id, label: p.name })) }]} />
      )}
      {f.archived && owner && (
        <div className="banner" role="note"><span className="grow">This feature is archived. It is hidden and not shared.</span>
          <Button small onClick={() => restoreFeature(wid!, f, solQ.items).then(() => toast('Feature restored')).catch((e) => toast(`Not restored: ${e.message}`, 'error'))}>Restore</Button></div>
      )}
      {(solQ.error || taskQ.error) && <p className="error" role="alert">{solQ.error || taskQ.error}</p>}

      {(owner || f.summary) && (
        <section className="card">
          <div className="section-head" style={{ marginBottom: editing ? 16 : 8 }}>
            <h3>Problem statement</h3>
            {owner && !editing && <Button small onClick={() => { setStmt(f.summary); setEditing(true) }}><Pencil />Edit</Button>}
          </div>
          {editing ? (
            <>
              <Field label="Problem statement"><textarea className="textarea" autoFocus value={stmt} onChange={(e) => setStmt(e.target.value)} /></Field>
              <div className="form-actions"><Button onClick={() => setEditing(false)}>Cancel</Button><Button variant="primary" loading={savingStmt} onClick={saveStmt}>Save</Button></div>
            </>
          ) : f.summary ? <p className="pre">{f.summary}</p> : <p className="meta">No problem statement yet. Use Edit to add one.</p>}
        </section>
      )}

      <section className="section">
        <SectionHeader title="UX solutions" count={live.length}
          action={owner && !adding && !f.archived ? <Button variant="primary" onClick={() => setAdding(true)}><Plus />Add solution</Button> : undefined} />
        {owner && adding && (
          <form className="card form-card active" style={{ marginBottom: 16 }} noValidate onSubmit={(e) => { e.preventDefault(); add() }}>
            <div className="form">
              <Field label="Solution title" error={err}>
                <input className="input" autoFocus value={title} placeholder="A concise solution title" aria-invalid={Boolean(err)} onChange={(e) => { setTitle(e.target.value); setErr('') }} />
              </Field>
              <Field label="Brief description" optional>
                <textarea className="textarea" value={brief} placeholder="What problem this solution addresses" onChange={(e) => setBrief(e.target.value)} />
              </Field>
            </div>
            <div className="form-actions">
              <Button onClick={() => { setAdding(false); setErr('') }}>Cancel</Button>
              <Button type="submit" variant="primary" loading={busy}>Add solution</Button>
            </div>
          </form>
        )}
        {solQ.loading ? <div className="list"><div className="list-empty">Loading…</div></div>
          : live.length === 0 ? <div className="list"><EmptyState title={owner ? 'No solutions yet' : 'No public solutions yet'} text={owner ? 'Add the first one. A title is enough.' : undefined} /></div>
          : sections.map((sec) => (
            <div key={sec} style={{ marginTop: sections.length > 1 ? 16 : 0 }}>
              {!(sections.length === 1 && sec === 'General') && <h3 style={{ marginBottom: 8 }}>{sec}</h3>}
              <div className="list">
                {live.filter((s) => (s.section || 'General') === sec).sort((a, b) => b.updatedAt - a.updatedAt).map((s) => <SolutionListRow key={s.id} wid={wid!} s={s} />)}
              </div>
            </div>
          ))}
      </section>

      {owner && (
        <section className="section">
          <SectionHeader title="To-dos for this feature" count={looseTasks.length} />
          <QuickAddTask wid={wid!} featureId={f.id} />
          {looseTasks.length > 0 && <div className="list" style={{ marginTop: 16 }}>{looseTasks.map((t) => <TaskRow key={t.id} wid={wid!} task={t} />)}</div>}
        </section>
      )}
    </>
  )
}
