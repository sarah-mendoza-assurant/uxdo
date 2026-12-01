import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { addItem, removeItem, updateItem } from '../lib/data'
import { todayStr } from '../lib/dates'
import type { Task } from '../lib/types'
import { AutoTextarea, DateChip, IconButton } from './ui'

/** One to-do row. The same record shows on the dashboard and inside its feature/solution. */
export function TaskRow({ wid, task, path }: { wid: string; task: Task; path?: string }) {
  const [title, setTitle] = useState(task.title)
  return (
    <div className={`task${task.done ? ' done' : ''}`}>
      <input type="checkbox" className="check" aria-label={`Complete: ${task.title}`} checked={task.done}
        onChange={(e) => updateItem(wid, 'tasks', task.id, { done: e.target.checked })} />
      <div className="task-main">
        <AutoTextarea className="task-title" value={title} aria-label="Task title"
          onChange={(e) => setTitle(e.target.value.replace(/\n/g, ' '))}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={() => title.trim() && title !== task.title && updateItem(wid, 'tasks', task.id, { title: title.trim() })} />
        {path && <div className="task-path">{path}</div>}
      </div>
      <DateChip value={task.date} onChange={(v) => updateItem(wid, 'tasks', task.id, { date: v })} />
      <IconButton label={`Delete task: ${task.title}`} onClick={() => removeItem(wid, 'tasks', task.id)}><Trash2 /></IconButton>
    </div>
  )
}

/** Type a title, press Enter. Nothing else required. */
export function QuickAddTask({ wid, date, featureId = '', solutionId = '' }:
  { wid: string; date?: string; featureId?: string; solutionId?: string }) {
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
      <div className="quick">
        <Plus aria-hidden />
        <input className="input" value={title} placeholder="Add a to-do..." aria-label="Add a to-do. Press Enter to save"
          onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </div>
      {err && <p className="error">{err}</p>}
    </div>
  )
}
