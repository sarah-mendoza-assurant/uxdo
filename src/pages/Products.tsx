import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { addItem, removeItem, useDocs } from '../lib/data'
import type { Feature, Product } from '../lib/types'

export default function Products() {
  const wid = useAuth().user!.uid
  const prodQ = useDocs<Product>(wid, 'products')
  const featQ = useDocs<Feature>(wid, 'features')
  const [name, setName] = useState('')
  const [fname, setFname] = useState<Record<string, string>>({})
  const error = prodQ.error || featQ.error

  return (
    <section>
      <h1>Products</h1>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <input className="grow" value={name} placeholder="New product name (e.g. Home Warranty)" onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) { addItem(wid, 'products', { name: name.trim(), description: '' }); setName('') } }} />
        <button onClick={() => { if (name.trim()) { addItem(wid, 'products', { name: name.trim(), description: '' }); setName('') } }}>Add product</button>
      </div>
      {prodQ.loading && <p className="muted">Loading…</p>}
      {!prodQ.loading && prodQ.items.length === 0 && <p className="empty">No products yet. Add one above.</p>}
      {prodQ.items.map((p) => {
        const feats = featQ.items.filter((f) => f.productId === p.id)
        const v = fname[p.id] ?? ''
        const add = () => {
          if (!v.trim()) return
          addItem(wid, 'features', { productId: p.id, productName: p.name, name: v.trim(), summary: '', status: 'active', visibility: 'private' })
          setFname({ ...fname, [p.id]: '' })
        }
        return (
          <div key={p.id} className="product">
            <div className="row between"><h2>{p.name}</h2>
              {feats.length === 0 && <button className="danger" onClick={() => confirm(`Delete product "${p.name}"?`) && removeItem(wid, 'products', p.id)}>Delete</button>}
            </div>
            <ul className="plain">
              {feats.map((f) => (
                <li key={f.id}><Link to={`/w/${wid}/feature/${f.id}`}>{f.name}</Link>{' '}
                  <span className="badge">{f.visibility}</span></li>
              ))}
            </ul>
            <div className="row">
              <input className="grow" value={v} placeholder="New feature (e.g. Agent Portal 3.0)" onChange={(e) => setFname({ ...fname, [p.id]: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && add()} />
              <button onClick={add}>Add feature</button>
            </div>
          </div>
        )
      })}
    </section>
  )
}
