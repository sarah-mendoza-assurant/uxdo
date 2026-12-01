import type { Feature, Solution } from './types'

export interface Hit {
  kind: 'feature' | 'solution'
  id: string
  title: string
  featureId: string
  parent: string // "Product › Feature" (empty for features, which show the product)
  productId: string
  section?: string
  status?: Solution['status']
  updatedAt: number
  score: number
  field: string // which field matched, shown to the user
  snippet: string
}

export const terms = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean)

/** Every search word must appear somewhere in the text. */
const hasAll = (text: string, ts: string[]) => ts.every((t) => text.toLowerCase().includes(t))

/** A short piece of text around the first match, so the user sees why it matched. */
export function snippetAround(text: string, ts: string[], radius = 70): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const low = flat.toLowerCase()
  const at = Math.min(...ts.map((t) => low.indexOf(t)).filter((i) => i >= 0))
  if (!isFinite(at)) return flat.slice(0, radius * 2)
  const start = Math.max(0, at - radius)
  const end = Math.min(flat.length, at + radius)
  return (start > 0 ? '…' : '') + flat.slice(start, end) + (end < flat.length ? '…' : '')
}

const SOLUTION_FIELDS: [keyof Solution, string][] = [
  ['quickNote', 'Brief description'], ['problem', 'Problem'], ['requirements', 'Requirements'], ['solution', 'UX solution'],
  ['rationale', 'Rationale'], ['edgeCases', 'Edge cases'], ['section', 'Category'],
]

/** Search features and solutions. Title matches rank above body matches; ties go to the most recently updated. */
export function search(query: string, features: Feature[], solutions: Solution[]): Hit[] {
  const ts = terms(query)
  if (ts.length === 0) return []
  const featById = new Map(features.map((f) => [f.id, f]))
  const hits: Hit[] = []

  for (const f of features) {
    const inTitle = hasAll(f.name, ts)
    const inProduct = hasAll(`${f.productName} ${f.name}`, ts)
    const inBody = hasAll(f.summary ?? '', ts)
    if (!inTitle && !inProduct && !inBody) continue
    hits.push({
      kind: 'feature', id: f.id, title: f.name, featureId: f.id, parent: f.productName, productId: f.productId, updatedAt: f.updatedAt,
      score: inTitle ? 100 : inProduct ? 60 : 30, field: inBody && !inTitle ? 'Problem statement' : '',
      snippet: inBody && !inTitle ? snippetAround(f.summary, ts) : '',
    })
  }

  for (const s of solutions) {
    const f = featById.get(s.featureId)
    const links = (s.refs ?? []).map((r) => `${r.type} ${r.url}`).join(' ')
    const inTitle = hasAll(s.title, ts)
    // First body field that contains every word wins; otherwise words may be spread across fields.
    const field = SOLUTION_FIELDS.find(([k]) => hasAll(String(s[k] ?? ''), ts))
    const all = [s.title, f?.name, f?.productName, ...SOLUTION_FIELDS.map(([k]) => String(s[k] ?? '')), links].join(' \n ')
    const inLinks = hasAll(links, ts)
    if (!inTitle && !field && !inLinks && !hasAll(all, ts)) continue
    hits.push({
      kind: 'solution', id: s.id, title: s.title, featureId: s.featureId, parent: f ? `${f.productName} › ${f.name}` : '', productId: f?.productId ?? '',
      section: s.section, status: s.status, updatedAt: s.updatedAt,
      score: inTitle ? 90 : field ? 50 : inLinks ? 40 : 20,
      field: inTitle ? '' : field ? field[1] : inLinks ? 'Links' : 'Multiple fields',
      snippet: !inTitle && field ? snippetAround(String(s[field[0]]), ts) : '',
    })
  }
  return hits
}

/** Every feature and solution as a plain list (no search words), for the browse pages. */
export function listAll(features: Feature[], solutions: Solution[]): Hit[] {
  const featById = new Map(features.map((f) => [f.id, f]))
  return [
    ...features.map((f): Hit => ({ kind: 'feature', id: f.id, title: f.name, featureId: f.id, parent: f.productName, productId: f.productId, updatedAt: f.updatedAt, score: 0, field: '', snippet: f.summary ?? '' })),
    ...solutions.map((s): Hit => {
      const f = featById.get(s.featureId)
      return { kind: 'solution', id: s.id, title: s.title, featureId: s.featureId, parent: f ? `${f.productName} › ${f.name}` : '', productId: f?.productId ?? '', section: s.section, status: s.status, updatedAt: s.updatedAt, score: 0, field: '', snippet: s.quickNote || s.problem || '' }
    }),
  ]
}
