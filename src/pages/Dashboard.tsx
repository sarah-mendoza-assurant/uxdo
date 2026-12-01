import { useState } from 'react'
import { Link } from 'react-router-dom'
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

  const featName = (id: string) => featQ.items.find((f) => f.id === id)?.name
  const ctx = (t: Task) => (t.solutionId ? solQ.items.find((s) => s.id === t.solutionId)?.title : featName(t.featureId))
  const overdue = overdueTasks(tasksQ.items, today)
  const list = tasksForDay(tasksQ.items, day)
  const recent = [...featQ.items].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5)
  const recentSol = [...solQ.items].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5)

  return (
    <>
      <section>
        <div className="row between">
          <h1>{day === today ? 'Today' : prettyDay(day)}</h1>
          <div className="row">
            <button aria-label="Previous day" onClick={() => setDay(shiftDay(day, -1))}>‹</button>
            <button onClick={() => setDay(today)} disabled={day === today}>Today</button>
            <button aria-label="Next day" onClick={() => setDay(shiftDay(day, 1))}>›</button>
          </div>
        </div>
        {day === today && <p className="muted">{prettyDay(today)}</p>}
        {tasksQ.error && <p className="error">Couldn't load to-dos: {tasksQ.error}</p>}
        {overdue.length > 0 && (
          <div className="overdue">
            <h3>Overdue</h3>
            <ul className="tasks">{overdue.map((t) => <TaskRow key={t.id} wid={wid} task={t} context={ctx(t)} />)}</ul>
          </div>
        )}
        <QuickAddTask wid={wid} date={day} />
        {tasksQ.loading ? <p className="muted">Loading…</p> : (
          <ul className="tasks">{list.map((t) => <TaskRow key={t.id} wid={wid} task={t} context={ctx(t)} />)}</ul>
        )}
        {!tasksQ.loading && list.length === 0 && <p className="empty">Nothing planned for this day. Type a to-do above.</p>}
      </section>

      <section>
        <h2>Recently worked on</h2>
        {recent.length === 0 && recentSol.length === 0 ? (
          <p className="empty">No work yet. <Link to="/products">Create your first product and feature</Link>.</p>
        ) : (
          <ul className="plain">
            {recent.map((f) => <li key={f.id}><Link to={`/w/${wid}/feature/${f.id}`}>{f.productName} › {f.name}</Link></li>)}
            {recentSol.map((s) => <li key={s.id}><Link to={`/w/${wid}/feature/${s.featureId}`}>{s.title}</Link> <span className={`badge ${s.status}`}>{s.status}</span></li>)}
          </ul>
        )}
      </section>
    </>
  )
}
