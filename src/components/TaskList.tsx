import { useState } from 'react'
import { addItem, removeItem, updateItem } from '../lib/data'
import { todayStr } from '../lib/dates'
import type { Task } from '../lib/types'

/** One to-do row. The same record shows on the dashboard and inside its feature/solution. */
export function TaskRow({ wid, task, context }: { wid: string; task: Task; context?: string }) {
  const [title, setTitle] = useState(task.title)
  return (
    <li className={`task${task.done ? ' done' : ''}`}>
      <input
        type="checkbox"
        aria-label={`Complete ${task.title}`}
        checked={task.done}
        onChange={(e) => updateItem(wid, 'tasks', task.id, { done: e.target.checked })}
      />
      <input
        className="task-title"
        value={title}
        aria-label="Task title"
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() && title !== task.title && updateItem(wid, 'tasks', task.id, { title: title.trim() })}
      />
      {context && <span className="chip">{context}</span>}
      <input
        type="date"
        aria-label="Reschedule"
        value={task.date}
        onChange={(e) => e.target.value && updateItem(wid, 'tasks', task.id, { date: e.target.value })}
      />
      <button className="icon" aria-label="Delete task" onClick={() => removeItem(wid, 'tasks', task.id)}>✕</button>
    </li>
  )
}

/** Type a title, press Enter. Nothing else required. */
export function QuickAddTask({
  wid, date, featureId = '', solutionId = '', placeholder = 'Add a to-do and press Enter',
}: { wid: string; date?: string; featureId?: string; solutionId?: string; placeholder?: string }) {
  const [title, setTitle] = useState('')
  const [err, setErr] = useState('')
  async function submit() {
    const t = title.trim()
    if (!t) return
    setTitle('')
    try {
      await addItem(wid, 'tasks', { title: t, date: date ?? todayStr(), done: false, featureId, solutionId })
      setErr('')
    } catch (e) {
      setTitle(t)
      setErr(e instanceof Error ? e.message : 'Could not save')
    }
  }
  return (
    <div>
      <input
        className="quick"
        value={title}
        placeholder={placeholder}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
      />
      {err && <p className="error">{err}</p>}
    </div>
  )
}
