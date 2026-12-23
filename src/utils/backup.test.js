import { describe, it, expect } from 'vitest'
import { makeBackup, mergeBackup, validateBackup, BACKUP_FORMAT } from './backup.js'

const data = {
  tasks: [{ id: 't1', title: 'One' }, { id: 't2', title: 'Two', parentId: 't1' }],
  projects: [{ id: 'p1', name: 'Home' }],
  tags: [{ id: 'g1', name: 'urgent' }],
  history: [],
}

describe('backup', () => {
  it('round-trips a backup with settings', () => {
    const b = JSON.parse(JSON.stringify(makeBackup(data, { theme: 'dark' })))
    expect(b.format).toBe(BACKUP_FORMAT)
    expect(b.counts).toEqual({ tasks: 2, projects: 1, tags: 1 })
    const r = validateBackup(b)
    expect(r.ok).toBe(true)
    expect(r.data.tasks).toHaveLength(2)
    expect(r.settings).toEqual({ theme: 'dark' })
  })

  it('accepts legacy v1 exports (no manifest)', () => {
    const r = validateBackup({ tasks: data.tasks, projects: [], tags: [], history: [], exportedAt: 1 })
    expect(r.ok).toBe(true)
    expect(r.settings).toBeNull()
  })

  it.each([
    [null, 'doesn’t contain a Todos backup'],
    [[], 'doesn’t contain a Todos backup'],
    [{ format: 'other-app', tasks: [] }, 'different app'],
    [{ format: BACKUP_FORMAT, version: 99, tasks: [] }, 'newer version'],
    [{ projects: [] }, 'no task list'],
    [{ tasks: [{ id: 'a' }] }, 'Task 1 is missing its title'],
    [{ tasks: [{ id: 'a', title: 'x' }, { id: 'a', title: 'y' }] }, 'share the id “a”'],
    [{ tasks: [], projects: [{ id: 'p' }] }, 'Project 1 is missing its name'],
    [{ tasks: [], tags: 'nope' }, 'tags list in this backup is damaged'],
  ])('rejects %j with a plain reason', (raw, msg) => {
    const r = validateBackup(raw)
    expect(r.ok).toBe(false)
    expect(r.error).toContain(msg)
  })

  it('still opens backups from before 0.3.0, and refuses another app’s', () => {
    const old = { format: BACKUP_FORMAT, version: 2, app: 'Todos', exportedAt: '2026-12-22T10:00:00.000Z', ...data }
    expect(validateBackup(old)).toMatchObject({ ok: true, at: Date.parse('2026-12-22T10:00:00.000Z') })
    expect(validateBackup({ app: 'Promptuary Tasks', version: 1, tasks: [] }).error).toContain('different app')
  })

  it('adding a backup keeps the newer copy, brings back trashed tasks and deletes nothing', () => {
    const empty = { projects: [], tags: [], lists: [], history: [], trash: [] }
    const here = { ...empty, tasks: [{ id: 'a', title: 'new', updatedAt: 5, timerStartedAt: 1 }, { id: 'mine', title: 'Mine' }], trash: [{ id: 'gone', task: {} }, { id: 'other', task: {} }] }
    const from = { ...empty, tasks: [{ id: 'a', title: 'old', updatedAt: 2 }, { id: 'gone', title: 'Back', timerStartedAt: 3 }], tags: [{ id: 'g', name: 'x' }] }
    const m = mergeBackup(here, from)
    expect(m.tasks.map(t => t.title)).toEqual(['new', 'Mine', 'Back'])
    expect(m.tasks[2].timerStartedAt).toBeNull() // only one timer runs
    expect(m.trash.map(t => t.id)).toEqual(['other'])
    expect(m.tags).toHaveLength(1)
  })
})
