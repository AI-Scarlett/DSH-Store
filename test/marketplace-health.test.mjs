import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

const workflow = readFileSync(new URL('../.github/workflows/marketplace-health.yml', import.meta.url), 'utf8')
const script = workflow.split("<<'NODE'\n")[1].split('\n          NODE')[0]

function check(t, catalog, pages) {
  const dir = mkdtempSync(join(tmpdir(), 'marketplace-health-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const summary = join(dir, 'summary')
  const result = spawnSync(process.execPath, ['--input-type=module'], {
    encoding: 'utf8',
    env: { GITHUB_STEP_SUMMARY: summary, GITHUB_REPOSITORY: 'test/store' },
    input: `
      const fixtures = ${JSON.stringify([catalog, pages])}
      globalThis.fetch = async url => {
        if (!url.endsWith('?branch=main&status=completed&per_page=100')) throw Error()
        const runs = fixtures[url.includes('catalog-automation.yml') ? 0 : 1]
        return { ok: !!runs, json: async () => ({ workflow_runs: runs }) }
      }
      ${script}`,
  })
  return { ...result, summary: readFileSync(summary, 'utf8') }
}

const success = { conclusion: 'success', updated_at: new Date().toISOString() }
const failure = { conclusion: 'failure' }

test('independent health check is read-only and tolerates transient failures', t => {
  assert.match(workflow, /permissions:\n  actions: read/)
  assert.doesNotMatch(workflow, /: write|uses:|secrets\./)
  const result = check(t, [failure, failure, success], [success])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.summary.match(/: OK/g).length, 2)
})

test('skipped and cancelled runs cannot hide a failure streak', t => {
  const result = check(t, [failure, { conclusion: 'skipped' }, failure, { conclusion: 'cancelled' }, failure, success], [success])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /::error title=catalog-automation.yml::Three consecutive/)
  assert.match(result.summary, /pages\.yml.*: OK/)
})

test('staleness thresholds follow each workflow cadence', t => {
  const older = [{ conclusion: 'success', updated_at: new Date(Date.now() - 15 * 3600000).toISOString() }]
  const result = check(t, older, older)
  assert.equal(result.status, 1)
  assert.match(result.summary, /catalog-automation\.yml.*: OK/)
  assert.match(result.stderr, /pages.yml::No successful run in 12h/)
})

test('unavailable history does not suppress the other check', t => {
  const result = check(t, null, [])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Cannot verify Actions history/)
  assert.match(result.stderr, /pages.yml::No successful run/)
})
