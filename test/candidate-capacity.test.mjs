import assert from 'node:assert/strict'
import test from 'node:test'
import { candidateRegistryBuffer } from '../src/candidates.mjs'

const pretty = value => Buffer.from(`${JSON.stringify(value, null, 2)}\n`)
const compact = value => Buffer.from(`${JSON.stringify(value)}\n`)

test('candidate change detection preserves pretty and compact registry bytes on no-op runs', () => {
  const doc = { entries: [{ id: 'a', description: '插件\n测试' }] }
  for (const format of [pretty, compact]) {
    const original = format(doc)
    assert.ok(candidateRegistryBuffer(JSON.parse(original), original).equals(original))
    const updated = { ...doc, entries: [] }
    assert.ok(candidateRegistryBuffer(updated, original).equals(format(updated)))
  }
})

test('candidate compaction retains every field and counts UTF-8 bytes including the final LF', () => {
  const limit = 5 * 1024 * 1024
  const doc = { entries: [{ id: 'a', description: '插件', evidence: '' }] }
  const original = pretty(doc)
  doc.entries[0].evidence = 'x'.repeat(limit - compact(doc).length)
  assert.ok(pretty(doc).length > limit)
  const result = candidateRegistryBuffer(doc, original)
  assert.equal(result.length, limit)
  assert.deepEqual(JSON.parse(result), doc)
  assert.ok(candidateRegistryBuffer(doc, result).equals(result))
  doc.entries[0].evidence += 'x'
  assert.throws(() => candidateRegistryBuffer(doc, original), /5 MiB/)
  assert.throws(() => candidateRegistryBuffer(doc, result), /5 MiB/)
})
