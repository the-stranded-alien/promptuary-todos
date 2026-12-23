// Every check on the production build, side by side. Run `npm run build` first.
// Each check gets its own fresh Chrome. Output is shown when a check ends.
import { spawn } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'

const own = join(mkdtempSync(join(tmpdir(), 'todos-dist-')), 'dist')
cpSync('dist', own, { recursive: true })
const serve = (port, dir) => spawn('npx', ['vite', 'preview', '--port', port, '--strictPort', '--outDir', dir], { stdio: 'ignore', detached: true })
const servers = [serve('4371', 'dist'), serve('4372', own)]
const up = async (url) => { for (let i = 0; i < 100; i++) { try { if ((await fetch(url)).ok) return } catch { /* not yet */ } await new Promise(r => setTimeout(r, 100)) } throw new Error(`${url} did not start`) }

const jobs = [
  ['interactions', 'interactions.mjs', {}],
  ['walkthrough', 'walkthrough.mjs', {}],
  ['offline and updates', 'pwa.mjs', { BASE_URL: 'http://localhost:4372', DIST: own }],
  ...['1280', '390'].flatMap(w => ['light', 'dark'].map(t => [`pages ${w} ${t}`, 'check.mjs', { WIDTHS: w, THEMES: t }])),
  ['contrast', 'contrast.mjs', {}],
  ['components', 'jsx-tags.mjs', {}],
]
const run = ([name, file, env]) => new Promise(done => {
  let out = ''
  const started = Date.now()
  const child = spawn('node', [`e2e/${file}`], { env: { BASE_URL: 'http://localhost:4371', ...process.env, ...env } })
  child.stdout.on('data', d => { out += d }); child.stderr.on('data', d => { out += d })
  child.on('close', code => {
    console.log(`\n${code ? '✘' : '✔'} ${name} (${Math.round((Date.now() - started) / 1000)}s)${code || process.env.VERBOSE ? `\n${out.trim()}` : ''}`)
    // On GitHub the reason also goes on the run's page, which can be read without the log
    if (code && process.env.GITHUB_ACTIONS) console.log(`::error title=${name}::${out.trim().split('\n').filter(l => /✘|fail|error/i.test(l)).slice(0, 12).join('\n').slice(0, 3000).replace(/%/g, '%25').replace(/\n/g, '%0A')}`)
    done(code ? 1 : 0)
  })
})

let failed = 0
try {
  await Promise.all([up('http://localhost:4371'), up('http://localhost:4372')])
  const queue = [...jobs]
  const lanes = Math.max(2, Math.min(5, availableParallelism() - 1))
  await Promise.all(Array.from({ length: lanes }, async () => {
    for (let j = queue.shift(); j; j = queue.shift()) { const bad = await run(j); failed += bad } // not `failed += await`: that reads the count too early
  }))
} finally {
  for (const s of servers) try { process.kill(-s.pid) } catch { /* already gone */ }
  rmSync(join(own, '..'), { recursive: true, force: true })
}
console.log(failed ? `\n${failed} check(s) failed` : '\nALL CHECKS PASSED')
process.exitCode = failed ? 1 : 0
