import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Globe, Lock, Plus, Trash2 } from 'lucide-react'
import { Breadcrumbs, Button, EmptyState, Field, Menu, MenuItem, PageHeader, RowLink, SectionHeader, useFeedback } from '../components/ui'
import { useAuth } from '../lib/auth'
import { addItem, removeItem, useDocById, useDocs } from '../lib/data'
import { ItemIcon } from '../lib/icons'
import type { Feature, Product } from '../lib/types'

/** Shared "focused creation form": narrow card, labelled fields, actions bottom-right. */
function CreateForm({ fields, onCancel, submitLabel, busy, onSubmit }:
  { fields: React.ReactNode; onCancel: () => void; submitLabel: string; busy: boolean; onSubmit: () => void }) {
  return (
    <form className="card form-card" noValidate onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
      <div className="form">{fields}</div>
      <div className="form-actions">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={busy}>{submitLabel}</Button>
      </div>
    </form>
  )
}

export function ProductNew() {
  const wid = useAuth().user!.uid
  const nav = useNavigate()
  const { toast } = useFeedback()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function create() {
    if (busy) return
    if (!name.trim()) return setErr('Product name is required.')
    setBusy(true)
    try {
      const id = await addItem(wid, 'products', { name: name.trim(), description: description.trim() })
      toast(`Product “${name.trim()}” created`)
      nav(`/products/${id}`)
    } catch (e) {
      toast(`Not created: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') // form keeps what was typed
      setBusy(false)
    }
  }
  return (
    <>
      <Breadcrumbs items={[{ label: 'Products', to: '/products' }, { label: 'Create product' }]} />
      <PageHeader title="Create product" />
      <CreateForm submitLabel="Create product" busy={busy} onCancel={() => nav('/products')} onSubmit={create} fields={<>
        <Field label="Product name" error={err}>
          <input className="input" value={name} autoFocus placeholder="For example, Home Warranty" aria-invalid={Boolean(err)} onChange={(e) => { setName(e.target.value); setErr('') }} />
        </Field>
        <Field label="Description" optional>
          <textarea className="textarea" value={description} placeholder="What this product is, in a sentence or two" onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </>} />
    </>
  )
}

export function ProductPage() {
  const wid = useAuth().user!.uid
  const { pid } = useParams()
  const nav = useNavigate()
  const { toast, confirm } = useFeedback()
  const prodQ = useDocById<Product>(wid, 'products', pid)
  const featQ = useDocs<Feature>(wid, 'features', [['productId', pid ?? '']])
  const p = prodQ.item

  if (prodQ.loading) return <p className="muted">Loading…</p>
  if (!p) return <div className="list"><EmptyState title="Product not found" action={<Link to="/products"><Button>Back to products</Button></Link>} /></div>

  const allFeats = featQ.items
  const feats = allFeats.filter((x) => !x.archived).sort((a, b) => b.updatedAt - a.updatedAt)
  async function remove() {
    const ok = await confirm({
      title: 'Delete this product?', body: `“${p!.name}” has no features (not even archived ones), so only the product itself will be permanently deleted. This cannot be undone.`,
      confirmLabel: 'Delete product', destructive: true,
    })
    if (!ok) return
    try { await removeItem(wid, 'products', p!.id); toast('Product deleted'); nav('/products') }
    catch (e) { toast(`Not deleted: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
  }

  return (
    <>
      <Breadcrumbs items={[{ label: 'Products', to: '/products' }, { label: p.name }]} />
      <PageHeader title={p.name} subtitle={p.description ? <span className="pre">{p.description}</span> : undefined}
        actions={allFeats.length === 0 ? <Menu label="More product actions">{(close) => <MenuItem danger onClick={() => { close(); remove() }}><Trash2 aria-hidden />Delete product</MenuItem>}</Menu> : undefined} />
      <section>
        <SectionHeader title="Features" count={feats.length}
          action={<Link to={`/products/${p.id}/features/new`}><Button variant="primary"><Plus />Create feature</Button></Link>} />
        {featQ.error && <p className="error" role="alert">{featQ.error}</p>}
        <div className="list">
          {featQ.loading ? <div className="list-empty">Loading…</div>
            : feats.length === 0 ? <EmptyState title="No features yet" text="Create a feature to start documenting UX solutions." />
            : feats.map((f) => (
              <RowLink key={f.id} to={`/w/${wid}/feature/${f.id}`} icon={<ItemIcon kind="feature" />} title={f.name}
                sub={f.summary.length > 160 ? f.summary.slice(0, 160) + '…' : f.summary}
                trailing={<span className="vis">{f.visibility === 'public' ? <Globe aria-hidden /> : <Lock aria-hidden />}{f.visibility === 'public' ? 'Public' : 'Private'}</span>} />
            ))}
        </div>
      </section>
    </>
  )
}

export function FeatureNew() {
  const wid = useAuth().user!.uid
  const { pid } = useParams()
  const nav = useNavigate()
  const { toast } = useFeedback()
  const prodQ = useDocById<Product>(wid, 'products', pid)
  const [name, setName] = useState('')
  const [summary, setSummary] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const p = prodQ.item
  if (prodQ.loading) return <p className="muted">Loading…</p>
  if (!p) return <div className="list"><EmptyState title="Product not found" action={<Link to="/products"><Button>Back to products</Button></Link>} /></div>

  async function create() {
    if (busy) return
    if (!name.trim()) return setErr('Feature name is required.')
    setBusy(true)
    try {
      const id = await addItem(wid, 'features', { productId: p!.id, productName: p!.name, name: name.trim(), summary: summary.trim(), status: 'active', visibility: 'private' })
      toast(`Feature “${name.trim()}” created`)
      nav(`/w/${wid}/feature/${id}`)
    } catch (e) {
      toast(`Not created: ${e instanceof Error ? e.message : 'unknown error'}`, 'error')
      setBusy(false)
    }
  }
  return (
    <>
      <Breadcrumbs items={[{ label: 'Products', to: '/products' }, { label: p.name, to: `/products/${p.id}` }, { label: 'Create feature' }]} />
      <PageHeader title="Create feature" subtitle={<>in {p.name}</>} />
      <CreateForm submitLabel="Create feature" busy={busy} onCancel={() => nav(`/products/${p.id}`)} onSubmit={create} fields={<>
        <Field label="Feature name" error={err}>
          <input className="input" value={name} autoFocus placeholder="For example, Agent Portal 3.0" aria-invalid={Boolean(err)} onChange={(e) => { setName(e.target.value); setErr('') }} />
        </Field>
        <Field label="Problem statement" optional>
          <textarea className="textarea" value={summary} placeholder="What problem does this feature address?" onChange={(e) => setSummary(e.target.value)} />
        </Field>
      </>} />
    </>
  )
}
