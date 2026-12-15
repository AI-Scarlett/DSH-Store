import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const workflow = readFileSync(new URL('../.github/workflows/candidate-pr-automerge.yml', import.meta.url), 'utf8')
test('scout requires same-repo, exact-head, candidate-only changes before auto-merge', () => {
  assert.match(workflow, /head\.repo\.full_name == github\.repository/)
  assert.match(workflow, /\.files\[\]\.path\] == \["registry\/candidates.json"\]/)
  assert.match(workflow, /--match-head-commit "\$HEAD_SHA"/)
  assert.doesNotMatch(workflow, /checkout@|\|\| true/)
})

test('only a signed and current candidate merge dispatches missing workflows', t => {
  if (spawnSync('jq', ['--version']).status !== 0) return t.skip('jq unavailable')
  const script = workflow.split('  publish:\n')[1].split('run: |\n')[1]
  const sha = 'a'.repeat(40)
  const run = (options = {}) => spawnSync('bash', ['-c', `
    gh() {
      case "$2" in
        */commits/main) echo "$MAIN" ;;
        */commits/*) echo "$RECORD" ;;
        */runs*) echo "$RUNS" ;;
        run) echo "$3" ;;
        *) return 1 ;;
      esac
    }
    ${script}`], { encoding: 'utf8', env: { PATH: process.env.PATH, MERGED: sha, GH_REPO: 'example/store',
    MAIN: options.main ?? sha, RUNS: JSON.stringify({ total_count: options.count ?? 0 }),
    RECORD: JSON.stringify({ sha, commit: { verification: { verified: options.signed ?? true } }, files: [{ filename: options.path ?? 'registry/candidates.json' }] }) } })
  assert.equal(run().stdout, 'pages.yml\ncandidate-dispatch.yml\n')
  for (const opts of [{ count: 1 }, { main: 'b'.repeat(40) }]) assert.equal(run(opts).stdout, '')
  for (const opts of [{ signed: false }, { path: 'README.md' }]) assert.notEqual(run(opts).status, 0)
})
