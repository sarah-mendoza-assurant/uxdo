import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { EmptyState, PageHeader, SectionHeader } from '../components/ui'
import { HitRow } from '../components/HitRow'
import { useAuth } from '../lib/auth'
import { useDocs } from '../lib/data'
import { search, terms } from '../lib/search'
import { STATUSES, type Feature, type Product, type Solution } from '../lib/types'
import { solutionStatusLabel } from '../components/ui'

export default function SearchPage() {
  const wid = useAuth().user!.uid
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const product = params.get('product') ?? ''
  const status = params.get('status') ?? ''
  const sort = params.get('sort') ?? 'match'
  const tab = params.get('type') ?? 'all'
  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); return n }, { replace: true })

  const featQ = useDocs<Feature>(wid, 'features')
  const solQ = useDocs<Solution>(wid, 'solutions')
  const prodQ = useDocs<Product>(wid, 'products')
  const ts = terms(q)
  const loading = featQ.loading || solQ.loading

  const hits = useMemo(() => {
    let r = search(q, featQ.items, solQ.items)
    if (product) r = r.filter((h) => h.productId === product)
    if (tab !== 'all') r = r.filter((h) => h.kind === (tab === 'features' ? 'feature' : 'solution'))
    if (status) r = r.filter((h) => h.kind === 'solution' && h.status === status)
    return r.sort((a, b) => (sort === 'recent' ? b.updatedAt - a.updatedAt : b.score - a.score || b.updatedAt - a.updatedAt))
  }, [q, product, status, sort, tab, featQ.items, solQ.items])

  const feats = hits.filter((h) => h.kind === 'feature')
  const sols = hits.filter((h) => h.kind === 'solution')
  // Tab counts ignore the tab itself so they stay stable while you switch.
  const base = useMemo(() => {
    let r = search(q, featQ.items, solQ.items)
    if (product) r = r.filter((h) => h.productId === product)
    if (status) r = r.filter((h) => h.kind === 'solution' && h.status === status)
    return r
  }, [q, product, status, featQ.items, solQ.items])
  const tabs = [
    { id: 'all', label: 'All', n: base.length },
    { id: 'features', label: 'Features', n: base.filter((h) => h.kind === 'feature').length },
    { id: 'solutions', label: 'Solutions', n: base.filter((h) => h.kind === 'solution').length },
  ]
  const row = (h: (typeof hits)[number]) => <HitRow key={h.kind + h.id} wid={wid} h={h} ts={ts} />

  return (
    <>
      <PageHeader title="Search" subtitle="Find features and solutions by title, problem, requirements, rationale, edge cases or link." />
      <div className="quick" role="search">
        <Search aria-hidden />
        <input className="input" type="search" value={q} autoFocus placeholder="Search features and solutions" aria-label="Search features and solutions"
          onChange={(e) => set('q', e.target.value)} />
      </div>
      <div className="row" style={{ margin: '16px 0' }}>
        <select className="select" style={{ width: 'auto' }} aria-label="Filter by product" value={product} onChange={(e) => set('product', e.target.value)}>
          <option value="">All products</option>
          {prodQ.items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="select" style={{ width: 'auto' }} aria-label="Filter by solution status" value={status} onChange={(e) => set('status', e.target.value)}>
          <option value="">Any status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{solutionStatusLabel(s)}</option>)}
        </select>
        <select className="select" style={{ width: 'auto' }} aria-label="Sort results" value={sort} onChange={(e) => set('sort', e.target.value)}>
          <option value="match">Best match</option>
          <option value="recent">Recently updated</option>
        </select>
      </div>
      <div className="tabs" role="tablist" aria-label="Result type">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => set('type', t.id === 'all' ? '' : t.id)}>
            {t.label}{ts.length > 0 && <span className="count">{t.n}</span>}
          </button>
        ))}
      </div>
      {(featQ.error || solQ.error) && <p className="error" role="alert">{featQ.error || solQ.error}</p>}

      {!ts.length ? (
        <div className="list"><EmptyState title="Start typing to search" text="Results update as you type. Every word you enter must match." /></div>
      ) : loading ? <div className="list"><div className="list-empty">Searching…</div></div>
      : hits.length === 0 ? (
        <div className="list"><EmptyState title={`No results for “${q}”`} text="Try fewer or different words, or clear the filters." /></div>
      ) : (
        <>
          <p className="meta" role="status" style={{ marginBottom: 8 }}>{hits.length} result{hits.length === 1 ? '' : 's'}</p>
          {feats.length > 0 && <section><SectionHeader title="Features" count={feats.length} /><div className="list">{feats.map(row)}</div></section>}
          {sols.length > 0 && <section className="section"><SectionHeader title="UX solutions" count={sols.length} /><div className="list">{sols.map(row)}</div></section>}
        </>
      )}
    </>
  )
}
