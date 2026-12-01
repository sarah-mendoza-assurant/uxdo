import { addItem } from '../lib/data'
import { ItemIcon } from '../lib/icons'
import type { Solution } from '../lib/types'
import { RowLink, StatusBadge } from './ui'

/** A whole-row link to the solution's page. */
export function SolutionListRow({ wid, s }: { wid: string; s: Solution }) {
  const preview = s.quickNote || s.problem || ''
  return (
    <RowLink to={`/w/${wid}/feature/${s.featureId}/solution/${s.id}`} icon={<ItemIcon kind="solution" section={s.section} />}
      title={s.title} sub={preview.length > 160 ? preview.slice(0, 160) + '…' : preview} trailing={<StatusBadge status={s.status} />} />
  )
}

export async function createSolution(wid: string, featureId: string, visibility: Solution['visibility'], title: string, section: string, brief = '') {
  return addItem(wid, 'solutions', {
    featureId, visibility, section: section || 'General', title, quickNote: brief, problem: '', requirements: '',
    solution: '', rationale: '', edgeCases: '', status: 'proposed', refs: [],
  })
}
