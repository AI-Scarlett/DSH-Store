import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = fileURLToPath(new URL('../', import.meta.url))

 test('domestic article routes map only to server-generated files in the current Pages release', async () => {
  const snippet = await readFile(new URL('../deploy/snippets/domestic-articles-locations.conf', import.meta.url), 'utf8')
  const plan = JSON.parse(await readFile(new URL('../docs/ops/domestic-articles-nginx-route-20261213.json', import.meta.url), 'utf8'))
  assert.match(snippet, /location = \/articles\/sitemap\.xml\s*\{\s*alias \/opt\/dsh-store-cn\/current\/marketplace\/articles\/sitemap\.xml;/)
  assert.match(snippet, /location \^~ \/articles\/\s*\{\s*alias \/opt\/dsh-store-cn\/current\/marketplace\/articles\//)
  assert.doesNotMatch(snippet, /try_files|rewrite|registry/)
  assert.equal(plan.sourceTemplate.file, 'deploy/snippets/domestic-articles-locations.conf')
  assert.equal(plan.productionTarget.serverId, 'dsh-store-cn-814823065')
  assert.equal(plan.productionTarget.configPath, '/etc/nginx/sites-available/dsh-store.cn.conf')
  assert.equal(plan.productionTarget.backupPathPrecondition, 'absent')
  assert.deepEqual(plan.exactRouteDirectives, [
    'location = /articles/sitemap.xml { alias /opt/dsh-store-cn/current/marketplace/articles/sitemap.xml; default_type application/xml; }',
    'location ^~ /articles/ { alias /opt/dsh-store-cn/current/marketplace/articles/; }',
  ])
  assert.match(plan.deployment.rollback, /Restore the exact Nginx backup/)
})
