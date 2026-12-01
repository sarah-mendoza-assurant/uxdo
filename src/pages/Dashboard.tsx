import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, FileText, Layers } from 'lucide-react'
import { Button, IconButton, StatusBadge } from '../components/ui'
import { QuickAddTask, TaskRow } from '../components/TaskList'
import { useAuth } from '../lib/auth'
import { useDocs } from '../lib/data'
import { prettyDay, shiftDay, todayStr } from '../lib/dates'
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
    const f = feat(t.featureId)
    return [parent(f), sol?.title].filter(Boolean).join(' › ')
  }
  const overdue = overdueTasks(tasksQ.items, today)
  const list = tasksForDay(tasksQ.items, day)

  type Recent = { key: string; kind: 'feature' | 'solution'; title: string; sub: string; to: string; updatedAt: number; solution?: Solution }
  const recent: Recent[] = [
    ...featQ.items.map((f): Recent => ({ key: 'f' + f.id, kind: 'feature', title: f.name, sub: f.productName, to: `/w/${wid}/feature/${f.id}`, updatedAt: f.updatedAt })),
    ...solQ.items.map((s): Recent => ({ key: 's' + s.id, kind: 'solution', title: s.title, sub: parent(feat(s.featureId)), to: `/w/${wid}/feature/${s.featureId}`, updatedAt: s.updatedAt, solution: s })),
  ].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{day === today ? 'Today' : prettyDay(day)}</h1>
          <p className="meta">{day === today ? prettyDay(today) : ' '}</p>
        </div>
        <div className="row">
          <IconButton label="Previous day" onClick={() => setDay(shiftDay(day, -1))}><ChevronLeft /></IconButton>
          <Button small onClick={() => setDay(today)} disabled={day === today}>Today</Button>
          <IconButton label="Next day" onClick={() => setDay(shiftDay(day, 1))}><ChevronRight /></IconButton>
        </div>
      </div>

      {tasksQ.error && <p className="error">Couldn't load to-dos: {tasksQ.error}</p>}
      <QuickAddTask wid={wid} date={day} />

      {overdue.length > 0 && (
        <div className="list" style={{ marginTop: 16 }}>
          <div className="overdue-head">Overdue</div>
          {overdue.map((t) => <TaskRow key={t.id} wid={wid} task={t} path={taskPath(t)} />)}
        </div>
      )}
      <div className="list" style={{ marginTop: 16 }}>
        {tasksQ.loading ? <div className="list-empty">Loading…</div>
          : list.length === 0 ? <div className="list-empty">Nothing planned for this day. Type a to-do above.</div>
          : list.map((t) => <TaskRow key={t.id} wid={wid} task={t} path={taskPath(t)} />)}
      </div>

      <section className="section">
        <div className="section-head"><h2>Recently worked on</h2></div>
        {recent.length === 0 ? (
          <div className="list"><div className="list-empty">No work yet. <Link to="/products/new">Create your first product</Link>.</div></div>
        ) : (
          <div className="list">
            {recent.map((r) => (
              <Link key={r.key} to={r.to} className="row-link">
                <span className="item-icon" aria-hidden>{r.kind === 'feature' ? <Layers /> : <FileText />}</span>
                <span className="grow">
                  <span className="title">{r.title}</span>
                  {r.sub && <span className="meta">{r.sub}</span>}
                </span>
                {r.solution && <StatusBadge status={r.solution.status} />}
                <ChevronRight className="chev" aria-hidden />
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
