import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import test from 'node:test'

const source = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8')
const run = source.split('Wait for this exact upload')[1].split('run: |\n')[1].split('      - name: Deploy')[0]
test('Pages retries use distinct names shared by upload, readiness and deployment', () => {
  assert.equal(source.match(/github-pages-\$\{\{ github.run_attempt \}\}/g).length, 3)
  assert.match(source, /steps\.upload\.outputs\.artifact_id/)
  assert.equal(spawnSync('bash', ['-n'], { input: run }).status, 0)
})

test('Pages tolerates delayed visibility but rejects wrong, duplicate, empty and expired artifacts', t => {
  if (spawnSync('jq', ['--version']).status !== 0) return t.skip('jq not installed')
  const record = { id: 42, name: 'github-pages-2', expired: false, size_in_bytes: 100 }
  const check = rows => spawnSync('bash', ['-c', `
    n=0
    sleep() { n=$((n+1)); }
    gh() { if [[ $n == 1 ]]; then echo '{"total_count":0,"artifacts":[]}'; else echo "$FIXTURE"; fi; }
    ${run}`], { env: { PATH: process.env.PATH, GITHUB_REPOSITORY: 'x/y', GITHUB_RUN_ID: '123', ARTIFACT_ID: '42',
      ARTIFACT_NAME: record.name, FIXTURE: JSON.stringify({ total_count: rows.length, artifacts: rows }) } }).status
  assert.equal(check([record]), 0)
  for (const rows of [[], [record, record], [{ ...record, id: 99 }], [{ ...record, expired: true }], [{ ...record, size_in_bytes: 0 }]]) assert.equal(check(rows), 1)
})
