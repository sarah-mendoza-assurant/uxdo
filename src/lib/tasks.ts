import type { Task } from './types'

/** Open tasks dated before `today` (overdue), oldest first. */
export function overdueTasks(tasks: Task[], today: string): Task[] {
  return tasks.filter((t) => !t.done && t.date < today).sort((a, b) => a.date.localeCompare(b.date))
}

/** Tasks for one day: open first, then done. */
export function tasksForDay(tasks: Task[], day: string): Task[] {
  return tasks
    .filter((t) => t.date === day)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt - b.createdAt)
}
