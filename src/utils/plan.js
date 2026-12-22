// ── Plan my day ────────────────────────────────────────────
// task.plannedFor: 'YYYY-MM-DD' (in My day for that date)
// task.estimate: minutes · task.block: { start: 'HH:MM' } (time-blocked)
import { addDaysISO } from './dates.js'

export const ESTIMATES = [15, 30, 45, 60, 90, 120, 180, 240]

export const formatMinutes = (m) => {
  if (!m) return '0m'
  const h = Math.floor(m / 60), r = Math.round(m % 60)
  return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`
}

export const plannedFor = (tasks, date) => tasks.filter(t => t.plannedFor === date && !t.parentId)

// Unfinished tasks planned for an earlier day
export const leftOver = (tasks, today) => tasks.filter(t => t.plannedFor && t.plannedFor < today && !t.completed && !t.parentId)

export const capacity = (planned, hours) => {
  const open = planned.filter(t => !t.completed)
  const minutes = open.reduce((s, t) => s + (t.estimate || 0), 0)
  const unestimated = open.filter(t => !t.estimate).length
  const available = Math.round(hours * 60)
  return { minutes, available, unestimated, over: minutes > available, ratio: available ? minutes / available : 0 }
}

// Ranked suggestions for today: overdue, due today, due within 3 days, high priority
export const suggestions = (tasks, today, limit = 12) => {
  const soon = addDaysISO(3, new Date(`${today}T12:00`))
  const reason = (t) => {
    if (t.dueDate && t.dueDate < today) return [0, 'Overdue']
    if (t.dueDate === today) return [1, 'Due today']
    if (t.dueDate && t.dueDate <= soon) return [2, 'Due soon']
    if (t.priority === 3) return [3, 'High priority']
    if (t.status === 'doing') return [4, 'In progress']
    return null
  }
  return tasks
    .filter(t => !t.completed && !t.parentId && t.plannedFor !== today)
    .map(t => ({ task: t, r: reason(t) }))
    .filter(x => x.r)
    .sort((a, b) => a.r[0] - b.r[0] || (b.task.priority - a.task.priority) || (a.task.dueDate ?? '').localeCompare(b.task.dueDate ?? ''))
    .slice(0, limit)
    .map(x => ({ task: x.task, why: x.r[1] }))
}

// Timeline: minutes since midnight
export const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
export const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

// Lay out time blocks: overlapping blocks share the width side by side
export const layoutBlocks = (planned, defaultMinutes = 30) => {
  const blocks = planned
    .filter(t => t.block?.start)
    .map(t => ({ task: t, start: toMin(t.block.start), end: toMin(t.block.start) + (t.estimate || defaultMinutes) }))
    .sort((a, b) => a.start - b.start || b.end - a.end)
  const cols = []
  for (const b of blocks) {
    let c = cols.findIndex(end => end <= b.start)
    if (c === -1) { c = cols.length; cols.push(0) }
    cols[c] = b.end
    b.col = c
  }
  // width: max columns among overlapping neighbours
  for (const b of blocks) b.cols = Math.max(...blocks.filter(o => o.start < b.end && b.start < o.end).map(o => o.col)) + 1
  return blocks
}

// Overlap warning for the plan (e.g. "Draft deck overlaps Call Sam")
export const overlaps = (blocks) => {
  const out = []
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
    if (blocks[i].start < blocks[j].end && blocks[j].start < blocks[i].end) out.push([blocks[i].task, blocks[j].task])
  }
  return out
}

// "~30m", "~1h", "~1.5h", "~90min" in quick-add
export const parseEstimate = (text) => {
  const m = text.match(/(?:^|\s)~\s?(\d+(?:\.\d+)?)\s?(m|min|mins|minutes|h|hr|hrs|hours?)\b/i)
  if (!m) return null
  const n = parseFloat(m[1])
  const minutes = /^h/i.test(m[2]) ? Math.round(n * 60) : Math.round(n)
  return minutes > 0 && minutes <= 24 * 60 ? { minutes, match: m[0] } : null
}
