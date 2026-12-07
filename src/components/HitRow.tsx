import { RowLink, StatusBadge } from './ui'
import { ItemIcon } from '../lib/icons'
import type { Hit } from '../lib/search'

/** Wraps matching words in <mark> so the user can see why a result matched. */
export function Marked({ text, ts }: { text: string; ts: string[] }) {
  if (!ts.length) return <>{text}</>
  const re = new RegExp(`(${ts.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return <>{text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}</>
}

/** One feature or solution as a navigable row. Used by Search and the browse pages. */
export function HitRow({ wid, h, ts }: { wid: string; h: Hit; ts: string[] }) {
  const snippet = h.snippet.length > 160 && !h.field ? h.snippet.slice(0, 160) + '…' : h.snippet
  return (
    <RowLink icon={<ItemIcon kind={h.kind} section={h.section} />}
      to={h.kind === 'feature' ? `/w/${wid}/feature/${h.id}` : `/w/${wid}/feature/${h.featureId}/solution/${h.id}`}
      title={<Marked text={h.title} ts={ts} />}
      sub={<>
        {h.parent && <span style={{ display: 'block' }}>{h.parent}</span>}
        {snippet && <span style={{ display: 'block' }}>{h.field ? `${h.field}: ` : ''}<Marked text={snippet} ts={ts} /></span>}
        {!snippet && h.field && <span style={{ display: 'block' }}>Matched in {h.field.toLowerCase()}</span>}
      </>}
      trailing={h.status && <StatusBadge status={h.status} />} />
  )
}
