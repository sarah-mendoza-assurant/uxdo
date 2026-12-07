import { useMemo, useState } from 'react'
import { RotateCcw, Trash2 } from 'lucide-react'
import { Button, EmptyState, PageHeader, SectionHeader, useFeedback } from '../components/ui'
import { useAuth } from '../lib/auth'
import { deleteFeature, deleteSolution, restoreFeature, restoreSolution, useDocs } from '../lib/data'
import { shortDate } from '../lib/dates'
import { ItemIcon } from '../lib/icons'
import type { Feature, Solution } from '../lib/types'

const day = (ms?: number) => (ms ? shortDate(new Date(ms).toISOString().slice(0, 10)) : '')

/** Archived features and solutions. This is the only place anything can be deleted permanently. */
export default function ArchivePage() {
  const wid = useAuth().user!.uid
  const { toast, confirm } = useFeedback()
  const featQ = useDocs<Feature>(wid, 'features')
  const solQ = useDocs<Solution>(wid, 'solutions')
  const [busy, setBusy] = useState('')

  const feats = useMemo(() => featQ.items.filter((f) => f.archived).sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0)), [featQ.items])
  // Solutions archived along with their feature are listed under that feature, not separately.
  const sols = useMemo(() => solQ.items.filter((s) => s.archived && s.archivedBy !== 'feature').sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0)), [solQ.items])
  const featById = useMemo(() => new Map(featQ.items.map((f) => [f.id, f])), [featQ.items])
  const countFor = (f: Feature) => solQ.items.filter((s) => s.featureId === f.id).length

  async function run(key: string, work: () => Promise<unknown>, done: string, fail: string) {
    setBusy(key)
    try { await work(); toast(done) } catch (e) { toast(`${fail}: ${e instanceof Error ? e.message : 'unknown error'}`, 'error') }
    setBusy('')
  }
  async function delFeature(f: Feature) {
    const n = countFor(f)
    const ok = await confirm({
      title: 'Delete permanently?',
      body: `“${f.name}”, its ${n} UX solution${n === 1 ? '' : 's'}, all their notes and attached files will be deleted forever. To-dos for this feature are kept but will no longer be linked to it. This cannot be undone.`,
      confirmLabel: 'Delete permanently', destructive: true,
    })
    if (ok) run('f' + f.id, () => deleteFeature(wid, f.id), 'Feature deleted permanently', 'Not deleted')
  }
  async function delSolution(s: Solution) {
    const ok = await confirm({
      title: 'Delete permanently?',
      body: `“${s.title}”, its notes and attached files will be deleted forever. Its to-dos stay on the feature but will no longer be linked to this solution. This cannot be undone.`,
      confirmLabel: 'Delete permanently', destructive: true,
    })
    if (ok) run('s' + s.id, () => deleteSolution(wid, s.id), 'Solution deleted permanently', 'Not deleted')
  }
  function restoreSol(s: Solution) {
    if (featById.get(s.featureId)?.archived) return toast('Restore its feature first.', 'error')
    run('s' + s.id, () => restoreSolution(wid, s), 'Solution restored', 'Not restored')
  }

  const loading = featQ.loading || solQ.loading
  return (
    <>
      <PageHeader title="Archive" subtitle="Archived items are hidden and not shared. Restore them, or delete them permanently here." />
      {(featQ.error || solQ.error) && <p className="error" role="alert">{featQ.error || solQ.error}</p>}
      {loading ? <div className="list"><div className="list-empty">Loading…</div></div>
        : feats.length === 0 && sols.length === 0 ? <div className="list"><EmptyState title="The archive is empty" text="Archive a feature or solution from its “...” menu. Nothing can be deleted until it has been archived." /></div>
        : (<>
          {feats.length > 0 && (
            <section>
              <SectionHeader title="Features" count={feats.length} />
              <div className="list">
                {feats.map((f) => (
                  <div className="arow" key={f.id}>
                    <span className="item-icon" aria-hidden><ItemIcon kind="feature" /></span>
                    <span className="grow"><span className="title">{f.name}</span>
                      <span className="meta" style={{ display: 'block' }}>{f.productName} · {countFor(f)} solution{countFor(f) === 1 ? '' : 's'} · Archived {day(f.archivedAt)}</span></span>
                    <Button small loading={busy === 'f' + f.id} onClick={() => run('f' + f.id, () => restoreFeature(wid, f, solQ.items.filter((s) => s.featureId === f.id)), 'Feature restored', 'Not restored')}><RotateCcw />Restore</Button>
                    <Button small variant="danger" disabled={busy === 'f' + f.id} onClick={() => delFeature(f)}><Trash2 />Delete permanently</Button>
                  </div>
                ))}
              </div>
            </section>
          )}
          {sols.length > 0 && (
            <section className="section">
              <SectionHeader title="UX solutions" count={sols.length} />
              <div className="list">
                {sols.map((s) => {
                  const parent = featById.get(s.featureId)
                  return (
                    <div className="arow" key={s.id}>
                      <span className="item-icon" aria-hidden><ItemIcon kind="solution" section={s.section} /></span>
                      <span className="grow"><span className="title">{s.title}</span>
                        <span className="meta" style={{ display: 'block' }}>{parent ? `${parent.productName} › ${parent.name}` : 'Feature no longer exists'} · Archived {day(s.archivedAt)}{parent?.archived ? ' · its feature is archived too' : ''}</span></span>
                      <Button small loading={busy === 's' + s.id} onClick={() => restoreSol(s)}><RotateCcw />Restore</Button>
                      <Button small variant="danger" disabled={busy === 's' + s.id} onClick={() => delSolution(s)}><Trash2 />Delete permanently</Button>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </>)}
    </>
  )
}
