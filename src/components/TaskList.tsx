import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { addItem, removeItem, updateItem } from '../lib/data'
import { todayStr } from '../lib/dates'
import type { Task, TaskStatus as TStatus } from '../lib/types'
import { AutoTextarea, DateChip, Menu, MenuItem, TASK_STATUSES, TaskStatus, taskState, useFeedback } from './ui'

/** One to-do row. The same record shows on the dashboard and inside its feature/solution. */
export function TaskRow({ wid, task, path }: { wid: string; task: Task; path?: string }) {
  const [title, setTitle] = useState(task.title)
  const { toast, confirm } = useFeedback()
  const state = taskState(task)

  function setStatus(v: (typeof TASK_STATUSES)[number]['value']) {
    const p = v === 'done' ? { done: true } : { done: false, status: v as TStatus }
    updateItem(wid, 'tasks', task.id, p).catch((e) => toast(`Not saved: ${e.message}`, 'error'))
  }
  async function remove() {
    const ok = await confirm({
      title: 'Delete this to-do?', body: `“${task.title}” will be permanently deleted. This cannot be undone.`,
      confirmLabel: 'Delete to-do', destructive: true,
    })
    if (ok) removeItem(wid, 'tasks', task.id).then(() => toast('To-do deleted')).catch((e) => toast(`Not deleted: ${e.message}`, 'error'))
  }
  return (
    <div className={`task${task.done ? ' done' : ''}`}>
      <input type="checkbox" className="check" aria-label={`Mark complete: ${task.title}`} checked={task.done}
        onChange={(e) => updateItem(wid, 'tasks', task.id, { done: e.target.checked })} />
      <div className="task-main">
        <AutoTextarea className="task-title" value={title} aria-label="Task title"
          onChange={(e) => setTitle(e.target.value.replace(/\n/g, ' '))}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={() => title.trim() && title !== task.title && updateItem(wid, 'tasks', task.id, { title: title.trim() })} />
        {path && <div className="task-path">{path}</div>}
      </div>
      <DateChip value={task.date} onChange={(v) => updateItem(wid, 'tasks', task.id, { date: v })} />
      <TaskStatus task={task} />
      <Menu label={`Actions for: ${task.title}`}>
        {(close) => (
          <>
            {TASK_STATUSES.map((s) => (
              <MenuItem key={s.value} current={state === s.value} onClick={() => { close(); setStatus(s.value) }}>Mark as {s.label.toLowerCase()}</MenuItem>
            ))}
            <MenuItem danger onClick={() => { close(); remove() }}><Trash2 aria-hidden />Delete to-do</MenuItem>
          </>
        )}
      </Menu>
    </div>
  )
}

/** Type a title, press Enter. Nothing else required. */
export function QuickAddTask({ wid, date, featureId = '', solutionId = '' }:
  { wid: string; date?: string; featureId?: string; solutionId?: string }) {
  const [title, setTitle] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit() {
    const t = title.trim()
    if (!t || busy) return
    setBusy(true)
    try {
      await addItem(wid, 'tasks', { title: t, date: date ?? todayStr(), done: false, status: 'todo', featureId, solutionId })
      setTitle(''); setErr('')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save') // keep what they typed
    }
    setBusy(false)
  }
  return (
    <div>
      <div className="quick">
        <Plus aria-hidden />
        <input className="input" value={title} placeholder="Add a to-do..." aria-label="Add a to-do. Press Enter to save"
          onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </div>
      {err && <p className="error" role="alert">{err}</p>}
    </div>
  )
}
