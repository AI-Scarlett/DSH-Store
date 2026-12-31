import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readScoutReviewQueue, selectProbes, selectScoutBatch } from '../scripts/probe-queue.mjs'

const now = Date.parse('2026-12-31T03:00:00.000Z')
const candidate = i => ({ id: `id-${String(i).padStart(4, '0')}`, status: 'discovered', route: 'direct-review',
  repositoryUrl: `https://github.com/example/plugin-${i}`, latestCommit: 'b'.repeat(40) })
const hint = i => ({ repositoryUrl: candidate(i).repositoryUrl.replace('example/', 'Example/'),
  latestCommit: candidate(i).latestCommit, sourceDigest: 'a'.repeat(64) })
const queue = (...entries) => ({ schemaVersion: 1, generatedAt: new Date(now).toISOString(), entries })

test('live Scout dispatch cannot substitute stale input, override eligibility or pass extra data', () => {
  const pool = [candidate(1),candidate(2),{...candidate(3),status:'reviewing'}]
  const select = (...rows) => selectScoutBatch(pool,JSON.stringify(rows))
  assert.deepEqual(select(hint(2)),[{repository:'example/plugin-2',commit:'b'.repeat(40)}])
  assert.deepEqual(select(hint(3),{...hint(2),latestCommit:'1'.repeat(40)}),[])
  assert.throws(()=>select(hint(1),hint(1)))
  assert.throws(()=>select({...hint(1),token:'no'}))
  assert.throws(()=>select(hint(1),hint(2),hint(3)))
  assert.throws(()=>select())
  pool.push(candidate(2));assert.deepEqual(select(hint(2)),[])
})

function hintFile(t) {
  const dir = mkdtempSync(join(tmpdir(), 'scout-queue-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'queue.json')
  return { path, parse(value) {
    writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value))
    return readScoutReviewQueue(path, now)
  } }
}

test('hints prioritize only an exact current discovered direct-review SHA; output comes from the registry', t => {
  const file = hintFile(t)
  const pool = [candidate(1), candidate(2), candidate(3), candidate(4),
    { ...candidate(5), status: 'reviewing' }, { ...candidate(6), status: 'rejected' },
    { ...candidate(7), route: 'monorepo-review' }, candidate(8), { ...candidate(8), status: 'reviewing' }]
  const ignored = [{ ...hint(3), latestCommit: 'c'.repeat(40) }, ...[5,6,7,8,9].map(hint)]
  assert.deepEqual(selectProbes(pool, 1, file.parse(queue(...ignored))), selectProbes(pool, 1))
  const hints = file.parse(queue(...ignored, hint(4)))
  assert.deepEqual(selectProbes(pool, 1, hints), [
    { repository: 'example/plugin-4', commit: candidate(4).latestCommit },
    { repository: 'example/plugin-1', commit: candidate(1).latestCommit },
  ])
  assert.deepEqual(selectProbes(pool, 2, hints).map(row => row.repository).sort(), ['example/plugin-2', 'example/plugin-3'])
})

test('small and large priority lanes rotate, share slots and never return a duplicate', t => {
  const file = hintFile(t)
  const pool = Array.from({ length: 620 }, (_, i) => candidate(i))
  for (const size of [1, 13, 48, 100]) {
    const hints = file.parse(queue(...Array.from({ length: size }, (_, i) => hint(619 - i))))
    const seen = new Set()
    let fast = 0
    for (let run = 1; run <= 620; run++) {
      const pair = selectProbes(pool, run, hints)
      assert.equal(new Set(pair.map(row => row.repository)).size, 2)
      const count = pair.filter(row => hints.has(`https://github.com/${row.repository}`)).length
      assert.ok(count <= 1)
      if (run <= 48) fast += count
      for (const row of pair) seen.add(row.repository)
    }
    assert.equal(fast, Math.min(48, size))
    assert.equal(seen.size, pool.length)
  }
})

test('invalid Scout files cannot take down the ordinary queue or grant admission', t => {
  const warnings = t.mock.method(console, 'warn', () => {})
  const file = hintFile(t)
  assert.equal(readScoutReviewQueue(file.path, now), null)
  assert.equal(warnings.mock.callCount(), 0)
  for (const invalid of ['{', ' '.repeat(256 * 1024) + JSON.stringify(queue(hint(1))),
    { ...queue(hint(1)), generatedAt: new Date(now + 1).toISOString() },
    { ...queue(hint(1)), generatedAt: new Date(now - 7 * 86400000 - 1).toISOString() },
    { ...queue(hint(1)), generatedAt: 'invalid' }, { ...queue(), schemaVersion: 2 },
    queue({ ...hint(1), sourceDigest: 'sha' }), queue({ ...hint(1), latestCommit: 'main' }),
    queue({ ...hint(1), repositoryUrl: 'https://github.com.example.org/owner/repo' }),
    queue({ ...hint(1), approved: true }), queue(hint(1), { ...hint(1), repositoryUrl: candidate(1).repositoryUrl }),
    queue(...Array.from({ length: 501 }, (_, i) => hint(i)))]) {
    assert.equal(file.parse(invalid), null)
  }
  assert.equal(file.parse(queue(...Array.from({ length: 500 }, (_, i) => hint(i)))).size, 500)
  if (process.platform !== 'win32') {
    symlinkSync(file.path, file.path + '.link')
    assert.equal(readScoutReviewQueue(file.path + '.link', now), null)
  }
  assert.ok(warnings.mock.callCount() >= 12)
})

test('dispatch reads optional hints without passing new probe inputs', () => {
  const workflow = readFileSync(new URL('../.github/workflows/candidate-dispatch.yml', import.meta.url), 'utf8')
  assert.match(workflow, /readScoutReviewQueue\('registry\/scout-review-queue.json'\)/)
  assert.match(workflow, /selectProbes\(registry.entries, Number\(process.env.GITHUB_RUN_NUMBER\), hints\)/)
  assert.match(workflow, /max-parallel: 2/)
  assert.doesNotMatch(workflow, /sourceDigest|contents: write|approved/)
})

test('dispatch covers a stable pool once per rotation and ignores display names', () => {
  const pool = Array.from({ length: 7 }, (_, i) => ({ id: String(i), status: 'discovered', route: 'direct-review',
    repositoryUrl: `https://github.com/example/plugin-${i}`, latestCommit: 'a'.repeat(40), name: 'display only' }))
  const rows = [1,2,3,4].flatMap(run => selectProbes(pool, run))
  assert.equal(new Set(rows.slice(0,7).map(row => row.repository)).size, 7)
  assert.equal(rows[0].repository, 'example/plugin-0')
  assert.equal(selectProbes(pool.slice(0,1), 2).length, 1)
  assert.deepEqual(selectProbes([{ ...pool[0], status: 'rejected' }, { ...pool[1], latestCommit: 'main' }], 1), [])
})

test('probe resolves current releases and never boots a third-party bundle', () => {
  const workflow = readFileSync(new URL('../.github/workflows/candidate-compatibility-probe.yml', import.meta.url), 'utf8')
  assert.match(workflow, /resolve-dsh-upgrade-matrix/)
  assert.match(workflow, /--dump-config/)
  assert.doesNotMatch(workflow, /--host 127|boot_pid|default: 0\.2\.2/)
})
