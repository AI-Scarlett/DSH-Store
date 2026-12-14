import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('robots replacement plan binds a unique old location and a single exact postimage', async () => {
  const plan = JSON.parse(await readFile(new URL('../docs/ops/domestic-robots-location-replacement-20261214.json', import.meta.url), 'utf8'))
  const aliases = await readFile(new URL('../deploy/dsh-store.cn-metadata-aliases.conf', import.meta.url), 'utf8')
  assert.equal(plan.production.configPath, '/etc/nginx/sites-available/dsh-store.cn.conf')
  assert.match(plan.production.exactOldRobotsBlock, /location = \/robots\.txt \{\n        default_type text\/plain;\n        try_files \$uri =404;\n    \}/)
  assert.equal(plan.production.oldRobotsBlockOccurrences, 1)
  assert.equal(plan.production.backupPathMustBeAbsent, true)
  assert.match(plan.deterministicGeneration.robotsReplacement, /exactly the single literal/)
  assert.match(plan.deterministicGeneration.scopeInvariant, /only the specified exact location replacement and sitemap insertion/)
  assert.match(aliases, /location = \/robots\.txt\s*\{\s*alias \/opt\/dsh-store-cn\/current\/marketplace\/robots\.txt;/)
  assert.match(aliases, /location = \/sitemap\.xml\s*\{\s*alias \/opt\/dsh-store-cn\/current\/marketplace\/sitemap\.xml;/)
  assert.match(plan.deployment.rollback, /restore exact backup/)
  assert.equal(plan.supersededPlanSha256, '57a5f799b9ac678c66b71ee66b57870cb6cf2d75de3128e09c0e17d182d01389')
})
