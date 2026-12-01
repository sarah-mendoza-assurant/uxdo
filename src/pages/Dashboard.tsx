import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, EmptyState, IconButton, PageHeader, RowLink, SectionHeader, StatusBadge } from '../components/ui'
import { QuickAddTask, TaskRow } from '../components/TaskList'
import { useAuth } from '../lib/auth'
import { useDocs } from '../lib/data'
import { prettyDay, shiftDay, todayStr } from '../lib/dates'
import { ItemIcon } from '../lib/icons'
import { overdueTasks, tasksForDay } from '../lib/tasks'
import type { Feature, Solution, Task } from '../lib/types'

export default function Dashboard() {
  const wid = useAuth().user!.uid
  const today = todayStr()
  const [day, setDay] = useState(today)
  const tasksQ = useDocs<Task>(wid, 'tasks')
  const featQ = useDocs<Feature>(wid, 'features')
  const solQ = useDocs<Solution>(wid, 'solutions')

  const feat = (id: string) => featQ.items.find((f) => f.id === id)
  const parent = (f?: Feature) => (f ? `${f.productName} › ${f.name}` : '')
  const taskPath = (t: Task) => {
    const sol = t.solutionId ? solQ.items.find((s) => s.id === t.solutionId) : undefined
    return [parent(feat(t.featureId)), sol?.title].filter(Boolean).join(' › ')
  }
  const overdue = overdueTasks(tasksQ.items, today)
  const list = tasksForDay(tasksQ.items, day)

  type Recent = { key: string; title: string; sub: string; to: string; updatedAt: number; kind: 'feature' | 'solution'; solution?: Solution }
  const recent: Recent[] = [
    ...featQ.items.filter((x) => !x.archived).map((f): Recent => ({ key: 'f' + f.id, kind: 'feature', title: f.name, sub: f.productName, to: `/w/${wid}/feature/${f.id}`, updatedAt: f.updatedAt })),
    ...solQ.items.filter((x) => !x.archived).map((s): Recent => ({ key: 's' + s.id, kind: 'solution', title: s.title, sub: parent(feat(s.featureId)), to: `/w/${wid}/feature/${s.featureId}/solution/${s.id}`, updatedAt: s.updatedAt, solution: s })),
  ].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6)

  return (
    <>
      <PageHeader title={day === today ? 'Today' : prettyDay(day)} subtitle={day === today ? prettyDay(today) : undefined}
        actions={<>
          <IconButton label="Previous day" onClick={() => setDay(shiftDay(day, -1))}><ChevronLeft /></IconButton>
          <Button small onClick={() => setDay(today)} disabled={day === today}>Today</Button>
          <IconButton label="Next day" onClick={() => setDay(shiftDay(day, 1))}><ChevronRight /></IconButton>
        </>} />

      {tasksQ.error && <p className="error" role="alert">Couldn't load to-dos: {tasksQ.error}</p>}
      <QuickAddTask wid={wid} date={day} />

      {overdue.length > 0 && (
        <div className="list" style={{ marginTop: 16 }}>
          <div className="overdue-head">Overdue</div>
          {overdue.map((t) => <TaskRow key={t.id} wid={wid} task={t} path={taskPath(t)} />)}
        </div>
      )}
      <div className="list" style={{ marginTop: 16 }}>
        {tasksQ.loading ? <div className="list-empty">Loading…</div>
          : list.length === 0 ? <EmptyState title="Nothing planned for this day" text="Type a to-do above and press Enter." />
          : list.map((t) => <TaskRow key={t.id} wid={wid} task={t} path={taskPath(t)} />)}
      </div>

      <section className="section">
        <SectionHeader title="Recently worked on" />
        <div className="list">
          {featQ.loading || solQ.loading ? <div className="list-empty">Loading…</div>
            : recent.length === 0 ? <EmptyState title="No activity yet" text="Features and solutions you work on will show up here." action={<Link to="/products/new"><Button variant="primary">Create product</Button></Link>} />
            : recent.map((r) => (
              <RowLink key={r.key} to={r.to} icon={<ItemIcon kind={r.kind} section={r.solution?.section} />} title={r.title} sub={r.sub}
                trailing={r.solution && <StatusBadge status={r.solution.status} />} />
            ))}
        </div>
      </section>
    </>
  )
}
