import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button, EmptyState, PageHeader, RowLink } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useDocs } from '../lib/data'
import { ItemIcon } from '../lib/icons'
import type { Product } from '../lib/types'

export default function Products() {
  const wid = useAuth().user!.uid
  const q = useDocs<Product>(wid, 'products')
  const items = [...q.items].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <>
      <PageHeader title="Products" actions={<Link to="/products/new"><Button variant="primary"><Plus />Create product</Button></Link>} />
      {q.error && <p className="error" role="alert">{q.error}</p>}
      <div className="list">
        {q.loading ? <div className="list-empty">Loading…</div>
          : items.length === 0 ? <EmptyState title="No products yet" text="A product holds your features and UX solutions, like Home Warranty." action={<Link to="/products/new"><Button variant="primary"><Plus />Create product</Button></Link>} />
          : items.map((p) => <RowLink key={p.id} to={`/products/${p.id}`} icon={<ItemIcon kind="product" />} title={p.name} sub={p.description} />)}
      </div>
    </>
  )
}
