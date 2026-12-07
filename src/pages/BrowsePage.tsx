import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { EmptyState, PageHeader, solutionStatusLabel } from '../components/ui'
import { HitRow } from '../components/HitRow'
import { useAuth } from '../lib/auth'
import { useDocs } from '../lib/data'
import { listAll, search, terms } from '../lib/search'
import { STATUSES, type Feature, type Product, type Solution } from '../lib/types'

/** "All features" and "UX solutions": everything of one kind, with a quick filter. */
export default function BrowsePage({ kind }: { kind: 'feature' | 'solution' }) {
  const wid = useAuth().user!.uid
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const product = params.get('product') ?? ''
  const status = params.get('status') ?? ''
  const sort = params.get('sort') ?? 'recent'
  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); return n }, { replace: true })
  const featQ = useDocs<Feature>(wid, 'features')
  const solQ = useDocs<Solution>(wid, 'solutions')
  const prodQ = useDocs<Product>(wid, 'products')
  const ts = terms(q)
  const liveFeats = useMemo(() => featQ.items.filter((x) => !x.archived), [featQ.items])
  const liveSols = useMemo(() => solQ.items.filter((x) => !x.archived), [solQ.items])
  const label = kind === 'feature' ? 'features' : 'UX solutions'

  const hits = useMemo(() => {
    let r = (ts.length ? search(q, liveFeats, liveSols) : listAll(liveFeats, liveSols)).filter((h) => h.kind === kind)
    if (product) r = r.filter((h) => h.productId === product)
    if (status) r = r.filter((h) => h.status === status)
    return r.sort((a, b) => sort === 'name' ? a.title.localeCompare(b.title) : ts.length && sort === 'match' ? b.score - a.score : b.updatedAt - a.updatedAt)
  }, [q, ts.length, kind, product, status, sort, liveFeats, liveSols])

  const loading = featQ.loading || solQ.loading
  return (
    <>
      <PageHeader title={kind === 'feature' ? 'All features' : 'UX solutions'} subtitle={loading ? undefined : `${hits.length} ${hits.length === 1 ? label.replace(/s$/, '') : label}`} />
      <div className="quick" role="search">
        <Search aria-hidden />
        <input className="input" type="search" value={q} placeholder={kind === 'feature' ? 'Search features by name, problem statement or product' : 'Search solutions by title, problem, requirements, rationale, edge cases or link'} aria-label={`Search ${label}`} onChange={(e) => set('q', e.target.value)} />
      </div>
      <div className="filters">
        <select className="select" aria-label="Filter by product" value={product} onChange={(e) => set('product', e.target.value)}>
          <option value="">All products</option>
          {prodQ.items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {kind === 'solution' && (
          <select className="select" aria-label="Filter by status" value={status} onChange={(e) => set('status', e.target.value)}>
            <option value="">Any status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{solutionStatusLabel(s)}</option>)}
          </select>
        )}
        <select className="select" aria-label="Sort" value={sort} onChange={(e) => set('sort', e.target.value)}>
          <option value="recent">Recently updated</option>
          <option value="name">Name A to Z</option>
          {ts.length > 0 && <option value="match">Best match</option>}
        </select>
      </div>
      {(featQ.error || solQ.error) && <p className="error" role="alert">{featQ.error || solQ.error}</p>}
      <div className="list">
        {loading ? <div className="list-empty">Loading…</div>
          : hits.length === 0 ? <EmptyState title={ts.length || product || status ? `No ${label} match` : `No ${label} yet`} text={ts.length || product || status ? 'Try different words or clear the filters. Every word you type must match.' : kind === 'feature' ? 'Create a product, then add a feature to it.' : 'Open a feature and add a solution.'} />
          : hits.map((h) => <HitRow key={h.id} wid={wid} h={h} ts={ts} />)}
      </div>
    </>
  )
}
