import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('domestic robots and root sitemap use the current Pages release aliases', async () => {
  const aliases = await readFile(new URL('../deploy/dsh-store.cn-metadata-aliases.conf', import.meta.url), 'utf8')
  const plan = JSON.parse(await readFile(new URL('../docs/ops/domestic-sitemap-robots-alias-20261214.json', import.meta.url), 'utf8'))
  assert.match(aliases, /location = \/robots\.txt\s*\{\s*alias \/opt\/dsh-store-cn\/current\/marketplace\/robots\.txt;/)
  assert.match(aliases, /location = \/sitemap\.xml\s*\{\s*alias \/opt\/dsh-store-cn\/current\/marketplace\/sitemap\.xml;/)
  assert.doesNotMatch(aliases, /location \/|location \^~|try_files|rewrite/)
  assert.equal(plan.production.configPath, '/etc/nginx/sites-available/dsh-store.cn.conf')
  assert.equal(plan.production.refreshHelperSha256, 'f59a3bc1071f5ac337578a3238cf9f387a697437c5c3f0074ba60371824ae14')
  assert.equal(plan.production.currentRelease, '/opt/dsh-store-cn/releases/20261124T004930Z-pages-42a55fb0a7ad')
  assert.match(plan.deployment.apply, /exact absent backup/)
})
