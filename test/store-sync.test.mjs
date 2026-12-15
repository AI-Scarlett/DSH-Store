import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, symlinkSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { collectChanges, expectedTree, mutationInput } from '../scripts/create-catalog-commit.mjs'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'store-sync-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('reviewed Store update derives only the primary command and version labels from Git', async t => {
  const dir = fixture(t)
  const cwd = process.cwd()
  const guide = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const detail = 'registry/catalog/details/dsh-safe-plugin-manager.json'
  const old = JSON.parse(readFileSync(new URL('../' + detail, import.meta.url)))
  const next = { ...old, commit: 'f'.repeat(40), version: '1.2.3', admission: { state: 'reviewed', binding: 'd'.repeat(64) } }
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  process.chdir(dir)
  try {
    mkdirSync('registry/catalog/details', { recursive: true })
    writeFileSync('README.md', guide)
    writeFileSync(detail, JSON.stringify(old))
    writeFileSync('registry/catalog.json', JSON.stringify({ entries: [old] }))
    writeFileSync('registry/admission-reviews.json', JSON.stringify({ reviews: [{ repositoryUrl: old.repositoryUrl, commit: next.commit, binding: next.admission.binding, verdict: 'approved' }] }))
    git('init', '-q'); git('add', '.')
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'base')
    const base = git('rev-parse', 'HEAD')
    writeFileSync(detail, JSON.stringify(next))
    await assert.rejects(collectChanges(base, true), /Inconsistent Store bridge|JSON/)
    writeFileSync('registry/catalog.json', JSON.stringify({ entries: [next] }))
    await collectChanges(base, true)
    const changes = await collectChanges(base)
    const tree = await expectedTree(base, changes)
    const text = git('show', `${tree}:README.md`)
    assert.ok(text.includes(`.git#${next.commit}'`))
    assert.ok(text.includes('| Catalog 固定版本 | `1.2.3`'))
    assert.ok(text.includes('0bc733064bfc8ff16f6e8144188a7ac563092e12'))
    const plan = { repository: 'AI-Scarlett/DSH-Store', branch: 'automation/catalog-123-1', base, changes }
    assert.equal(mutationInput(plan).fileChanges.additions.length, 3)
    changes.at(-1).contents = Buffer.from('unrelated edit')
    assert.throws(() => mutationInput(plan), /Unsafe/)
    writeFileSync('README.md', 'unrelated edit')
    await assert.rejects(collectChanges(base, true), /drift/)
    writeFileSync(detail, JSON.stringify({ ...next, admission: {} }))
    await assert.rejects(collectChanges(base), /Missing reviewed/)
  } finally { process.chdir(cwd) }
})

test('HTTPS root must track the release pointer, not even a currently equivalent snapshot', t => {
  const dir = fixture(t)
  const script = readFileSync(new URL('../deploy/refresh-from-pages.sh', import.meta.url), 'utf8')
  const fn = script.match(/check_storefront_pointer\(\) \{[\s\S]*?\n\}/)[0]
  const check = scheme => spawnSync('bash', ['-c', `${fn}\ncheck_storefront_pointer`], {
    env: { PATH: process.env.PATH, deploy_root: dir, current_link: join(dir, 'current'), health_scheme: scheme },
  }).status
  assert.equal(check('http'), 0)
  assert.equal(check('https'), 1)
  mkdirSync(join(dir, 'local-site')); mkdirSync(join(dir, 'old'))
  symlinkSync(join(dir, 'old'), join(dir, 'current'))
  const link = join(dir, 'local-site/current')
  symlinkSync(join(dir, 'old'), link)
  assert.equal(check('https'), 1)
  rmSync(link); symlinkSync(join(dir, 'current'), link)
  assert.equal(check('https'), 0)
  assert.match(script, /check_storefront_pointer\nln -s "\$candidate"/)
})
