import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('international Nginx route plan is exact and Pages-current scoped', async () => {
  const snippet = await readFile(new URL('../deploy/dsh-store.intl-article-metadata-locations.conf', import.meta.url), 'utf8')
  const plan = JSON.parse(await readFile(new URL('../docs/ops/international-refresh-runtime-guard-20261214.json', import.meta.url), 'utf8'))
  for (const [route, file] of [
    ['/robots.txt', 'robots.txt'],
    ['/sitemap.xml', 'sitemap.xml'],
    ['/articles/sitemap.xml', 'articles/sitemap.xml'],
    ['/articles/', 'articles/'],
  ]) {
    assert.ok(snippet.includes(`location = ${route} {`) || snippet.includes(`location ^~ ${route} {`))
    assert.ok(snippet.includes(`/opt/dsh-store/current/marketplace/${file}`))
    assert.ok(plan.exactLocationDirectives.some(value => value.startsWith(`location${route.endsWith('/') && route !== '/articles/sitemap.xml' ? ' ^~' : ' ='} ${route} `)))
  }
  assert.equal(plan.production.configPath, '/etc/nginx/sites-available/dsh-store.conf')
  assert.equal(plan.production.configBackupMustBeAbsent, true)
  assert.equal(plan.exactLocationDirectives.length, 4)
  assert.equal(plan.production.expectedConfigPostimageSha256, '788f9f4418221692880b8e060af5d0f4bd9bb3436b68db7cb7d48cdeae8a1720')
  assert.match(plan.deployment.rollback, /exact newly created backups/)
})

test('international guide check does not require the domestic-only route', async () => {
  const helper = await readFile(new URL('../deploy/refresh-from-pages.sh', import.meta.url), 'utf8')
  assert.match(helper, /if test "\$store_domain" = dsh-store\.cn; then\s+# The domestic bundle route[\s\S]*?domestic_public_check="usage-guide \/dsh-store-guide\/"\s+fi/)
  assert.match(helper, /\$domestic_public_check/)
})
