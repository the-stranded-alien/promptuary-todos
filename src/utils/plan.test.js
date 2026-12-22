import { describe, it, expect } from 'vitest'
import { formatMinutes, capacity, suggestions, leftOver, layoutBlocks, overlaps, parseEstimate, toMin, toHHMM } from './plan.js'

const today = '2026-11-26'
const t = (o) => ({ id: Math.random().toString(36).slice(2), title: 'x', completed: false, priority: 0, ...o })

describe('plan my day', () => {
  it('formats minutes', () => {
    expect([0, 15, 60, 90, 135].map(formatMinutes)).toEqual(['0m', '15m', '1h', '1h 30m', '2h 15m'])
  })
  it('capacity counts open estimates and flags overbooking', () => {
    const c = capacity([t({ estimate: 120 }), t({ estimate: 300 }), t({ estimate: 60, completed: true }), t()], 6)
    expect(c).toMatchObject({ minutes: 420, available: 360, unestimated: 1, over: true })
  })
  it('suggests overdue, due today, due soon and high priority, in that order', () => {
    const list = suggestions([
      t({ title: 'hp', priority: 3 }), t({ title: 'soon', dueDate: '2026-11-28' }), t({ title: 'late', dueDate: '2026-11-20' }),
      t({ title: 'today', dueDate: today }), t({ title: 'later', dueDate: '2026-12-20' }), t({ title: 'planned', dueDate: today, plannedFor: today }),
      t({ title: 'done', dueDate: today, completed: true }),
    ], today)
    expect(list.map(x => [x.task.title, x.why])).toEqual([['late', 'Overdue'], ['today', 'Due today'], ['soon', 'Due soon'], ['hp', 'High priority']])
  })
  it('finds unfinished tasks from earlier days', () => {
    expect(leftOver([t({ plannedFor: '2026-11-25' }), t({ plannedFor: '2026-11-25', completed: true }), t({ plannedFor: today })], today)).toHaveLength(1)
  })
  it('lays out overlapping blocks side by side and reports overlaps', () => {
    const a = t({ title: 'a', block: { start: '09:00' }, estimate: 60 })
    const b = t({ title: 'b', block: { start: '09:30' }, estimate: 30 })
    const c = t({ title: 'c', block: { start: '10:00' } })
    const blocks = layoutBlocks([a, b, c, t({ title: 'no block' })])
    expect(blocks.map(x => [x.task.title, x.start, x.end, x.col, x.cols])).toEqual([['a', 540, 600, 0, 2], ['b', 570, 600, 1, 2], ['c', 600, 630, 0, 1]])
    expect(overlaps(blocks).map(([x, y]) => [x.title, y.title])).toEqual([['a', 'b']])
  })
  it('parses ~estimates and converts times', () => {
    expect(parseEstimate('Write deck ~1.5h')).toMatchObject({ minutes: 90 })
    expect(parseEstimate('Call ~30m')).toMatchObject({ minutes: 30 })
    expect(parseEstimate('~ 45 min standup')).toMatchObject({ minutes: 45 })
    expect(parseEstimate('about 30 people')).toBeNull()
    expect([toMin('09:30'), toHHMM(570)]).toEqual([570, '09:30'])
  })
})
