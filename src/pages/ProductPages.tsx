import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, Globe, Lock, Plus, Trash2 } from 'lucide-react'
import { Button, Field, Menu } from '../components/ui'
import { Notice } from '../components/Notice'
import { useAuth } from '../lib/auth'
import { addItem, removeItem, useDocById, useDocs } from '../lib/data'
import type { Feature, Product } from '../lib/types'

export function ProductNew() {
  const wid = useAuth().user!.uid
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function create() {
    if (!name.trim()) return setErr('Product name is required.')
    setBusy(true)
    try {
      const id = await addItem(wid, 'products', { name: name.trim(), description: description.trim() })
      nav(`/products/${id}`, { state: { notice: `Product “${name.trim()}” created.` } })
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not create product')
      setBusy(false)
    }
  }
  return (
    <>
      <div className="crumbs"><Link to="/products">Products</Link><ChevronRight aria-hidden /><span>Create product</span></div>
      <div className="page-head"><h1>Create product</h1></div>
      <form className="card form-card" onSubmit={(e) => { e.preventDefault(); create() }}>
        <div className="form">
          <Field label="Product name">
            <input className="input" value={name} autoFocus placeholder="For example, Home Warranty" aria-invalid={Boolean(err)}
              onChange={(e) => { setName(e.target.value); setErr('') }} />
            {err && <span className="error">{err}</span>}
          </Field>
          <Field label="Description" optional>
            <textarea className="textarea" value={description} placeholder="What this product is, in a sentence or two" onChange={(e) => setDescription(e.target.value)} />
          </Field>
        </div>
        <div className="form-actions">
          <Button type="button" onClick={() => nav('/products')}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>Create product</Button>
        </div>
      </form>
    </>
  )
}

export function ProductPage() {
  const wid = useAuth().user!.uid
  const { pid } = useParams()
  const nav = useNavigate()
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  const prodQ = useDocById<Product>(wid, 'products', pid)
  const featQ = useDocs<Feature>(wid, 'features', [['productId', pid ?? '']])
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [summary, setSummary] = useState('')
  const [err, setErr] = useState('')
  const p = prodQ.item

  if (prodQ.loading) return <p className="muted">Loading…</p>
  if (!p) return <div className="list"><div className="list-empty">Product not found. <Link to="/products">Back to products</Link></div></div>

  async function createFeature() {
    if (!name.trim()) return setErr('Feature name is required.')
    try {
      await addItem(wid, 'features', { productId: p!.id, productName: p!.name, name: name.trim(), summary: summary.trim(), status: 'active', visibility: 'private' })
      setName(''); setSummary(''); setAdding(false); setErr('')
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not create feature') }
  }
  const feats = [...featQ.items].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <>
      <div className="crumbs"><Link to="/products">Products</Link><ChevronRight aria-hidden /><span>{p.name}</span></div>
      <Notice text={notice} />
      <div className="page-head">
        <div>
          <h1>{p.name}</h1>
          {p.description && <p className="meta pre" style={{ maxWidth: 720 }}>{p.description}</p>}
        </div>
        {feats.length === 0 && (
          <Menu label="More product actions">
            {(close) => <button className="danger" onClick={() => { close(); if (confirm(`Delete product "${p.name}"? This cannot be undone.`)) removeItem(wid, 'products', p.id).then(() => nav('/products')) }}><Trash2 aria-hidden />Delete product</button>}
          </Menu>
        )}
      </div>

      <section>
        <div className="section-head">
          <h2>Features<span className="count">{feats.length}</span></h2>
          {!adding && <Button variant="primary" onClick={() => setAdding(true)}><Plus />Create feature</Button>}
        </div>
        {adding && (
          <form className="card form-card" style={{ marginBottom: 16 }} onSubmit={(e) => { e.preventDefault(); createFeature() }}>
            <div className="form">
              <Field label="Feature name">
                <input className="input" autoFocus value={name} placeholder="For example, Agent Portal 3.0" aria-invalid={Boolean(err)} onChange={(e) => { setName(e.target.value); setErr('') }} />
                {err && <span className="error">{err}</span>}
              </Field>
              <Field label="Overview" optional>
                <textarea className="textarea" value={summary} placeholder="Short overview of this feature" onChange={(e) => setSummary(e.target.value)} />
              </Field>
            </div>
            <div className="form-actions">
              <Button type="button" onClick={() => { setAdding(false); setErr('') }}>Cancel</Button>
              <Button type="submit" variant="primary">Create feature</Button>
            </div>
          </form>
        )}
        {featQ.error && <p className="error">{featQ.error}</p>}
        <div className="list">
          {featQ.loading ? <div className="list-empty">Loading…</div>
            : feats.length === 0 ? <div className="list-empty">No features yet. Create one to start documenting UX solutions.</div>
            : feats.map((f) => (
              <Link key={f.id} to={`/w/${wid}/feature/${f.id}`} className="row-link">
                <span className="grow">
                  <span className="title">{f.name}</span>
                  {f.summary && <span className="meta">{f.summary.length > 140 ? f.summary.slice(0, 140) + '…' : f.summary}</span>}
                </span>
                <span className="vis">{f.visibility === 'public' ? <Globe aria-hidden /> : <Lock aria-hidden />}{f.visibility === 'public' ? 'Public' : 'Private'}</span>
                <ChevronRight className="chev" aria-hidden />
              </Link>
            ))}
        </div>
      </section>
    </>
  )
}
