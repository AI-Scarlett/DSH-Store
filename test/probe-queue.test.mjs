import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { selectProbes } from '../scripts/probe-queue.mjs'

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
