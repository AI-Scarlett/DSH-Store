import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import test from 'node:test'
import { catalogBridgeBuffer, loadCatalogFromFiles, splitCatalogDocument } from '../src/catalog.mjs'
import { COMPATIBILITY_HOLD_PREFIX } from '../src/catalog-compatibility-policy.mjs'

const execFileAsync = promisify(execFile)
const root = fileURLToPath(new URL('../', import.meta.url))

test('root sitemap separation ignores the robots article-sitemap declaration', async () => {
  const script = await readFile(join(root, 'deploy/refresh-from-pages.sh'), 'utf8')
  assert.match(script, /root_urls=re\.findall\(r'<loc>\(\[\^<\]\+\)<\/loc>',root_sitemap\)/)
  assert.match(script, /origin\+'\/articles\/sitemap\.xml' not in robots/)
  assert.match(script, /any\('\/articles\/' in url for url in root_urls\)/)
  assert.doesNotMatch(script, /origin\+'\/articles\/sitemap\.xml' not in robots or '\/articles\/' in root_sitemap/)
})

test('domestic release health check uses the exact published guide route independently of site prefix', async () => {
  const script = await readFile(join(root, 'deploy/refresh-from-pages.sh'), 'utf8')
  assert.match(script, /domestic_public_check="usage-guide \/dsh-store-guide\/"/)
  assert.doesNotMatch(script, /domestic_public_check="usage-guide \$site_prefix\/dsh-store-guide\/"/)
})

test('international release manifest does not require the domestic-only store guide', async () => {
  const script = await readFile(join(root, 'deploy/refresh-from-pages.sh'), 'utf8')
  const requiredStart = script.indexOf('required = {', script.indexOf('python3 - "$incoming/release-manifest.json"'))
  const requiredEnd = script.indexOf("if not required.issubset(files):", requiredStart)
  assert.ok(requiredStart >= 0 && requiredEnd > requiredStart)
  const gate = script.slice(requiredStart, requiredEnd)
  assert.match(gate, /'marketplace\/about\/deepseek-harness-guide\/index\.html'/)
  assert.match(gate, /if domain == 'dsh-store\.cn':[\s\S]*required\.add\('marketplace\/dsh-store-guide\/index\.html'\)/)
  assert.doesNotMatch(gate, /required\.add\('marketplace\/about\/deepseek-harness-guide\/index\.html'\)/)
})

test('server-managed article routes are validated and generated in the current Pages release', async () => {
  const script = await readFile(join(root, 'deploy/refresh-from-pages.sh'), 'utf8')
  assert.match(script, /build\.get\('serverArticles',\{\}\)\.get\('builder'\)/)
  assert.match(script, /\.startswith\('marketplace\/articles\/'\)/)
  assert.match(script, /origin\+'\/articles\/'\+slug\+'\/'/)
  assert.match(script, /\(pathlib\.Path\(sys\.argv\[1\]\)\/'marketplace\/articles'\/slug\/'index\.html'\)/)
  assert.match(script, /marketplace\/articles\//)
  assert.match(script, /check_public\s+published=1\s+switched=0\s+printf 'DSH_STORE_REFRESH_OK/)
  const routes = await readFile(join(root, 'deploy/snippets/domestic-articles-locations.conf'), 'utf8')
  assert.match(routes, /location = \/articles\/sitemap\.xml/)
  assert.match(routes, /alias \/opt\/dsh-store-cn\/current\/marketplace\/articles\/sitemap\.xml/)
  assert.match(routes, /location \^~ \/articles\//)
  assert.match(routes, /alias \/opt\/dsh-store-cn\/current\/marketplace\/articles\//)
})

test('domestic Nginx route plan binds exact source directives and production target', async () => {
  const plan = JSON.parse(await readFile(join(root, 'docs/ops/domestic-articles-nginx-route-20261213.json'), 'utf8'))
  assert.equal(plan.productionTarget.domain, 'dsh-store.cn')
  assert.equal(plan.productionTarget.configPath, '/etc/nginx/sites-available/dsh-store.cn.conf')
  assert.deepEqual(plan.exactRouteDirectives, [
    'location = /articles/sitemap.xml { alias /opt/dsh-store-cn/current/marketplace/articles/sitemap.xml; default_type application/xml; }',
    'location ^~ /articles/ { alias /opt/dsh-store-cn/current/marketplace/articles/; }',
  ])
  assert.match(plan.deployment.rollback, /Restore the exact Nginx backup/)
  assert.match(plan.deployment.apply, /atomically replace config/)
  assert.match(plan.deployment.refresh, /unchanged persistent source/)
})

test('production refresher obtains the server article builder from the pinned GitHub API commit first', async () => {
  const script = await readFile(join(root, 'deploy/refresh-from-pages.sh'), 'utf8')
  const apiUrl = 'https://api.github.com/repos/AI-Scarlett/DSH-Store/contents/scripts/build-server-articles.py?ref=$source_sha'
  const rawUrl = 'https://raw.githubusercontent.com/AI-Scarlett/DSH-Store/$source_sha/scripts/build-server-articles.py'
  const apiOffset = script.indexOf(apiUrl)
  const rawOffset = script.indexOf(rawUrl)
  const shaCheckOffset = script.indexOf('sha256sum "$builder_path"', rawOffset)
  assert.ok(apiOffset >= 0 && rawOffset > apiOffset && shaCheckOffset > rawOffset,
    'the API source, raw fallback, and post-download hash check must remain ordered')
  assert.match(script.slice(apiOffset - 180, rawOffset), /Accept: application\/vnd\.github\.raw\+json/)
  assert.match(script, /DSH_STORE_REFRESH_API_OK source=/)
  assert.match(script, /DSH_STORE_REFRESH_RAW_FALLBACK source=/)
})

test('all non-authority artifact downloads fall back to immutable Raw source, final manifest remains the hash authority', async () => {
  const script = await readFile(join(root, 'deploy/refresh-from-pages.sh'), 'utf8')
  const start = script.indexOf('download_artifact() {')
  const end = script.indexOf('\n}\n\nexport pages_base', start)
  assert.ok(start >= 0 && end > start)
  const helper = script.slice(start, end)
  assert.match(helper, /\$pages_base\/\$\{pages_path_prefix\}\$path/)
  assert.match(helper, /raw\.githubusercontent\.com\/AI-Scarlett\/DSH-Store\/\$source_sha\/\$path/)
  assert.match(helper, /release-manifest\.json\|\*\.lock\|\.\.\/\*\|\/\*/)
  assert.match(script, /sha256sum.*expectedSha|sha256.*metadata\['sha256'\]/)
  assert.match(script, /size.*metadata\['size'\]/)
  assert.match(script, /DSH_STORE_REFRESH_RAW_FALLBACK path=%s source=%s/)
  assert.match(script, /release-manifest\.json.*sourceCommit/s)
})

test('production candidate gate accepts a held manager but rejects an exposed install action',
  { skip: process.platform === 'win32' }, async () => {
    const fixture = await mkdtemp(join(tmpdir(), 'dsh-store-refresh-fixture-'))
    try {
      await mkdir(join(fixture, 'scripts'), { recursive: true })
      await Promise.all([
        cp(join(root, 'package.json'), join(fixture, 'package.json')),
        cp(join(root, 'src'), join(fixture, 'src'), { recursive: true }),
        cp(join(root, 'marketplace'), join(fixture, 'marketplace'), { recursive: true }),
        cp(join(root, 'registry'), join(fixture, 'registry'), { recursive: true }),
        cp(join(root, 'scripts/build-marketplace-static.mjs'), join(fixture, 'scripts/build-marketplace-static.mjs')),
        cp(join(root, 'scripts/ranking-github-metadata.mjs'), join(fixture, 'scripts/ranking-github-metadata.mjs')),
        cp(join(root, 'scripts/static-marketplace-seo-copy.mjs'), join(fixture, 'scripts/static-marketplace-seo-copy.mjs')),
        cp(join(root, 'scripts/build-server-articles.py'), join(fixture, 'scripts/build-server-articles.py')),
      ])
      const catalog = await loadCatalogFromFiles()
      const manager = catalog.entries.find(entry => entry.id === 'dsh-safe-plugin-manager')
      assert.ok(manager)
      manager.status = 'unlisted'
      manager.statusReason = `${COMPATIBILITY_HOLD_PREFIX} fixture has no exact compatible result`
      const split = splitCatalogDocument(catalog)
      await Promise.all([
        writeFile(join(fixture, 'registry/catalog.json'), catalogBridgeBuffer(split.bridge)),
        writeFile(join(fixture, 'registry/catalog-index.json'), `${JSON.stringify(split.index, null, 2)}\n`),
        writeFile(join(fixture, 'registry/catalog/details/dsh-safe-plugin-manager.json'), `${JSON.stringify(manager, null, 2)}\n`),
      ])
      await execFileAsync(process.execPath, [join(fixture, 'scripts/build-marketplace-static.mjs'),
        '--out', '_site', '--source-sha', 'a'.repeat(40)], { cwd: fixture })
      const script = await readFile(join(root, 'deploy/refresh-from-pages.sh'), 'utf8')
      const candidateGate = /python3 - "\$candidate" <<'PY'\n([\s\S]*?)\nPY/.exec(script)?.[1]
      assert.ok(candidateGate, 'production candidate validation block must remain present')
      const artifact = join(fixture, '_site')
      const passed = await execFileAsync('python3', ['-c', candidateGate, artifact])
      assert.match(passed.stdout, /DSH_STORE_CANDIDATE_OK .* unlisted MIT/)

      const homePath = join(artifact, 'marketplace/index.html')
      const home = await readFile(homePath, 'utf8')
      const indexBytes = await readFile(join(artifact, 'registry/catalog-index.json'))
      const index = JSON.parse(indexBytes.toString('utf8'))
      const indexSha256 = createHash('sha256').update(indexBytes).digest('hex')
      assert.match(home, new RegExp(`<meta name="dsh-catalog-index-sha256" content="${indexSha256}">`))
      assert.match(home, new RegExp(`<meta name="dsh-catalog-index-bytes" content="${indexBytes.byteLength}">`))
      assert.match(home, new RegExp(`<meta name="dsh-catalog-index-count" content="${index.entries.length}">`))
      assert.equal((home.match(/data-static-home-plugin-id=/g) || []).length, 6, 'homepage must render six catalog previews in static HTML')
      assert.doesNotMatch(home, /home-plugin-placeholder/, 'homepage must not ship empty loading cards')
      const app = await readFile(join(artifact, 'marketplace/app.js'), 'utf8')
      assert.match(app, /new URL\('catalog-index\.json', new URL\(CATALOG_URL, window\.location\.href\)\)\.href/)
      assert.match(app, /Catalog index SHA-256 does not match the build/)
      const homeCss = await readFile(join(artifact, 'marketplace/home-redesign.css'), 'utf8')
      assert.match(homeCss, /body\.home-page \.featured-grid \{[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/)
      assert.match(homeCss, /body\.home-page \.featured-card \{[\s\S]*?min-height: 0 !important/)
      assert.match(homeCss, /body\.home-page \.catalog-gateway \{[\s\S]*?min-height: 0 !important/)
      const exposed = home.replace('data-copy-target="install-command" disabled aria-disabled="true"', 'data-copy-target="install-command"')
      assert.notEqual(exposed, home)
      await writeFile(homePath, exposed)
      const releasePath = join(artifact, 'release-manifest.json')
      const release = JSON.parse(await readFile(releasePath, 'utf8'))
      release.files['marketplace/index.html'] = {
        size: Buffer.byteLength(exposed),
        sha256: createHash('sha256').update(exposed).digest('hex'),
      }
      await writeFile(releasePath, `${JSON.stringify(release, null, 2)}\n`)
      await assert.rejects(execFileAsync('python3', ['-c', candidateGate, artifact]), error => {
        assert.match(error.stderr, /static homepage exposes an unavailable manager install command/)
        return true
      })
    } finally {
      await rm(fixture, { recursive: true, force: true })
    }
  })
