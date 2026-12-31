import { lstatSync, readFileSync } from 'node:fs'

const github = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/
const commit = /^[a-f0-9]{40}$/
const maxAge = 7 * 24 * 60 * 60 * 1000

function exactFields(value, fields) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value, key))
}

// The digest is an opaque audit reference, not evidence of eligibility. No
// field from the optional hint file is ever forwarded to the probe workflow.
export function readScoutReviewQueue(path, now = Date.now()) {
  try {
    const stat = lstatSync(path)
    if (!stat.isFile() || stat.size > 256 * 1024) throw new Error('Invalid queue file')
    const value = JSON.parse(readFileSync(path, 'utf8'))
    if (!exactFields(value, ['schemaVersion', 'generatedAt', 'entries']) || value.schemaVersion !== 1
      || !Array.isArray(value.entries) || value.entries.length > 500) throw new Error('Invalid queue')
    const created = Date.parse(value.generatedAt)
    if (!Number.isFinite(created) || new Date(created).toISOString() !== value.generatedAt
      || created > now || now - created > maxAge) throw new Error('Invalid queue time')
    const hints = new Map()
    for (const row of value.entries) {
      if (!exactFields(row, ['repositoryUrl', 'latestCommit', 'sourceDigest'])
        || typeof row.repositoryUrl !== 'string' || !github.test(row.repositoryUrl)
        || typeof row.latestCommit !== 'string' || !commit.test(row.latestCommit)
        || typeof row.sourceDigest !== 'string' || !/^[a-f0-9]{64}$/.test(row.sourceDigest)) throw new Error('Invalid hint')
      const key = row.repositoryUrl.toLowerCase()
      if (hints.has(key)) throw new Error('Duplicate hint')
      hints.set(key, row.latestCommit)
    }
    return hints
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('::warning::Ignoring invalid or stale Scout hints; using normal rotation')
    return null
  }
}

// Dedicated dispatch never substitutes unrelated work if the snapshot is stale.
export function selectScoutBatch(entries, raw) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 2048) throw new Error('Invalid Scout input')
  const rows = JSON.parse(raw)
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 2) throw new Error('Invalid Scout batch size')
  const seen = new Set()
  return rows.flatMap(row => {
    if (!exactFields(row, ['repositoryUrl','latestCommit','sourceDigest']) || typeof row.repositoryUrl !== 'string'
      || !github.test(row.repositoryUrl) || typeof row.latestCommit !== 'string' || !commit.test(row.latestCommit)
      || typeof row.sourceDigest !== 'string' || !/^[a-f0-9]{64}$/.test(row.sourceDigest)) throw new Error('Invalid Scout hint')
    const key = row.repositoryUrl.toLowerCase()
    if (seen.has(key)) throw new Error('Duplicate Scout hint')
    seen.add(key)
    const matches = entries.filter(e => e.repositoryUrl?.toLowerCase() === key)
    if (matches.length !== 1 || matches[0].latestCommit !== row.latestCommit) return []
    return selectProbes(matches, 1)
  })
}

// Use actual runs rather than wall time: delayed cron events must not skip slots.
export function selectProbes(entries, run, hints = null) {
  if (!Number.isSafeInteger(run) || run < 1) throw new Error('Invalid dispatch run')
  const seen = new Set(), ambiguous = new Set()
  for (const entry of entries) {
    if (typeof entry.repositoryUrl !== 'string') continue
    const key = entry.repositoryUrl.toLowerCase()
    if (seen.has(key)) ambiguous.add(key)
    seen.add(key)
  }
  const pool = entries.filter(e => e.status === 'discovered' && e.route === 'direct-review'
    && typeof e.repositoryUrl === 'string' && github.test(e.repositoryUrl) && !ambiguous.has(e.repositoryUrl.toLowerCase())
    && typeof e.latestCommit === 'string' && commit.test(e.latestCommit)).sort((a,b) => a.id.localeCompare(b.id, 'en'))
  if (!pool.length) return []
  const probe = row => ({ repository: row.repositoryUrl.slice('https://github.com/'.length), commit: row.latestCommit })
  if (hints?.size) {
    const ready = [], regular = []
    for (const row of pool) {
      const matching = hints.get(row.repositoryUrl.toLowerCase()) === row.latestCommit
      if (matching) ready.push(row)
      else regular.push(row)
    }
    // A priority lane must not crowd out ordinary candidates or repeatedly
    // probe one deferred hint. Spread small batches over at most 48 runs.
    if (ready.length && ready.length < regular.length) {
      const period = Math.min(48, Math.ceil(pool.length / 2))
      const slots = Math.min(period, ready.length)
      const count = n => Math.ceil(n * slots / period)
      const used = count(run - 1)
      const offset = ((run - 1) * 2 - used) % regular.length
      const priority = count(run) > used
      const first = priority ? ready[used % ready.length] : regular[(offset + 1) % regular.length]
      return [probe(first), probe(regular[offset])]
    }
  }
  const offset = ((run - 1) * 2) % pool.length
  return Array.from({ length: Math.min(2, pool.length) }, (_, i) => probe(pool[(offset + i) % pool.length]))
}
