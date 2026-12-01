import { Link } from 'react-router-dom'
import { ChevronRight, Layers, Plus } from 'lucide-react'
import { Button } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useDocs } from '../lib/data'
import type { Product } from '../lib/types'

export default function Products() {
  const wid = useAuth().user!.uid
  const q = useDocs<Product>(wid, 'products')
  const items = [...q.items].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <>
      <div className="page-head">
        <h1>Products</h1>
        <Link to="/products/new"><Button variant="primary"><Plus />Create product</Button></Link>
      </div>
      {q.error && <p className="error">{q.error}</p>}
      <div className="list">
        {q.loading ? <div className="list-empty">Loading…</div>
          : items.length === 0 ? (
            <div className="list-empty">
              <p>No products yet.</p>
              <p className="meta" style={{ margin: '4px 0 16px' }}>A product holds your features and UX solutions, like Home Warranty.</p>
              <Link to="/products/new"><Button variant="primary"><Plus />Create product</Button></Link>
            </div>
          ) : items.map((p) => (
            <Link key={p.id} to={`/products/${p.id}`} className="row-link">
              <span className="item-icon" aria-hidden><Layers /></span>
              <span className="grow">
                <span className="title">{p.name}</span>
                {p.description && <span className="meta">{p.description}</span>}
              </span>
              <ChevronRight className="chev" aria-hidden />
            </Link>
          ))}
      </div>
    </>
  )
}
