// Use actual runs rather than wall time: delayed cron events must not skip slots.
export function selectProbes(entries, run) {
  if (!Number.isSafeInteger(run) || run < 1) throw new Error('Invalid dispatch run')
  const pool = entries.filter(e => e.status === 'discovered' && e.route === 'direct-review'
    && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(e.repositoryUrl)
    && /^[a-f0-9]{40}$/.test(e.latestCommit)).sort((a,b) => a.id.localeCompare(b.id, 'en'))
  if (!pool.length) return []
  const offset = ((run - 1) * 2) % pool.length
  return Array.from({ length: Math.min(2, pool.length) }, (_, i) => {
    const row = pool[(offset + i) % pool.length]
    return { repository: row.repositoryUrl.slice('https://github.com/'.length), commit: row.latestCommit }
  })
}
