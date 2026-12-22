import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { RELEASES } from './releases.js'

describe('releases', () => {
  it('has notes for the version being shipped', () => {
    expect(RELEASES[0].version).toBe(JSON.parse(readFileSync('package.json', 'utf8')).version)
    for (const r of RELEASES) expect(r.notes.length).toBeGreaterThan(0)
  })
})
