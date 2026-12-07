import { describe, expect, it } from 'vitest'
import { shiftDay } from './dates'
import { overdueTasks, tasksForDay } from './tasks'
import type { Task } from './types'

const t = (over: Partial<Task>): Task => ({
  id: 'x', title: 't', date: '2026-12-01', done: false, featureId: '', solutionId: '',
  createdAt: 1, updatedAt: 1, ...over,
})

describe('tasks', () => {
  it('finds overdue open tasks only', () => {
    const list = [t({ id: 'a', date: '2026-11-30' }), t({ id: 'b', date: '2026-11-29', done: true }), t({ id: 'c' })]
    expect(overdueTasks(list, '2026-12-01').map((x) => x.id)).toEqual(['a'])
  })
  it('lists open tasks before done ones for a day', () => {
    const list = [t({ id: 'a', done: true }), t({ id: 'b' })]
    expect(tasksForDay(list, '2026-12-01').map((x) => x.id)).toEqual(['b', 'a'])
  })
  it('shifts days across month boundaries', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28')
  })
})
