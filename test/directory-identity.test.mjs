import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import * as directory from '../marketplace/lib/plugin-directory.js'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const client = read('src/client.js')
const site = read('marketplace/app.js')
function extract(source, start, end, globals = {}) {
  const from = source.indexOf(start)
  const to = source.indexOf(end, from + start.length)
  assert.ok(from >= 0 && to > from)
  return vm.runInNewContext(`(${source.slice(from, to).trim()})`, globals)
}
const desktop = extract(client, 'function createDesktopKnownDirectory(', 'function desktopDirectoryStatusLabel(', {
  desktopDirectoryCategories: extract(client, 'function desktopDirectoryCategories(', 'function desktopDirectoryCategoryLabel('),
})
const handoff = extract(client, 'function desktopDirectoryGitHubInstallEntry(', 'function desktopDirectoryGitHubInstallReady(')
const repo = 'https://github.com/example/mono'
const candidates = [{ id: 'candidate', name: 'Candidate', repositoryUrl: repo, status: 'reviewing', topics: [] }]
const index = { entries: [{ sourceId: 'a', alias: 'pkg-a', repositoryUrl: repo, kind: 'dsh-plugin', sourceIndex: 0 }] }
const updatedAt = '2026-11-01T02:03:00.000Z'

for (const [name, create, linked] of [
  ['web', (entries, candidates, discoveryIndex) => directory.createKnownPluginDirectory(entries, candidates, { discoveryIndex }), row => row.collectedBy],
  ['desktop', (entries, candidates, discovery) => desktop({ entries }, { candidates, discovery }), row => row.catalogEntry?.id],
]) {
  test(`${name}: preserve each sibling and reject cross-repository ID/alias collisions`, () => {
    const catalog = ['a', 'b'].map(id => ({ id, packageName: `pkg-${id}`, repositoryUrl: repo }))
    const discovery = { entries: [...index.entries, { ...index.entries[0], sourceIndex: 1, repositoryUrl: `${repo}-fork` },
      { ...index.entries[0], sourceIndex: 2, sourceId: 'unrelated', alias: 'other' }] }
    for (const entries of [catalog, catalog.toReversed()]) {
      const rows = create(entries, [{ ...candidates[0], id: 'a' }], discovery)
      assert.ok(!linked(rows.find(row => row.source === 'candidate')))
      assert.equal(linked(rows[0]), 'a')
      assert.ok(!linked(rows[1]) && !linked(rows[2]))
      assert.equal(rows.filter(row => linked(row) === 'b').length, 1)
      if (name === 'desktop') {
        assert.equal(handoff(rows[2]), null)
        assert.equal(handoff(rows.find(row => row.source === 'candidate')), null)
      }
    }
  })

  test(`${name}: real directory retains all Catalog IDs, public rows and candidates`, () => {
    const registry = name => JSON.parse(read(`registry/${name}.json`))
    const catalog = registry('catalog-index').entries
    const candidates = registry('candidates').entries
    const discovery = registry('discovery-index')
    const rows = create(catalog, candidates, discovery)
    assert.deepEqual(new Set(rows.map(linked).filter(Boolean)), new Set(catalog.map(entry => entry.id)))
    assert.equal(rows.filter(row => row.source === 'discovery').length, discovery.entries.length)
    assert.equal(rows.filter(row => row.candidateStatus || row.candidateEntry).length, candidates.length)
  })
}

test('website displays source times, not a local fetch time, even for partial results', () => {
  const sourceNote = {}
  const state = { locale: 'en', catalog: { registry: { updatedAt } }, candidatesUpdatedAt: '2026-12-11T07:46:00Z' }
  const render = extract(site, 'function renderDirectorySourceNote(', 'function detailItem(', {
    state, els: { sourceNote }, escape: String, t: (_, args) => args?.date || '',
  })
  render()
  assert.match(sourceNote.innerHTML, /2026-11-01 02:03 UTC.*2026-12-11 07:46 UTC.*Unknown/)
  state.discoveryIndex = { source: { generatedAt: '2026-10-30T20:22:00Z', recordCount: 1 } }
  render()
  assert.match(sourceNote.innerHTML, /2026-10-30 20:22 UTC/)
})

for (const failDiscovery of [true, false]) {
  test(`desktop: publish first supplement independently and retain it after ${failDiscovery ? 'discovery' : 'candidate'} failure`, async () => {
    const slow = Promise.withResolvers()
    const partial = Promise.withResolvers()
    const load = extract(client, 'async function fetchDesktopDirectorySnapshot(', 'function desktopDirectoryCategories(', {
      fetchDesktopCatalogIndex: async () => [], desktopErrorCode: () => 'UNAVAILABLE',
      fetchDesktopDiscoveryDocument: async () => failDiscovery ? slow.promise : { value: index },
      fetchDesktopDirectoryDocument: async () => failDiscovery ? { value: { entries: candidates, registry: { updatedAt } } } : slow.promise,
      validateDesktopDiscoveryIndex: value => value, validateDesktopCandidateRegistry: value => value,
      DESKTOP_DIRECTORY_SOURCES: {}, DESKTOP_CANDIDATE_MAX_BYTES: 1024, DESKTOP_DISCOVERY_TIMEOUT_MS: 1000,
    })
    const pending = load({}, partial.resolve)
    const first = await partial.promise
    assert.equal(first.discoveryLoading, failDiscovery)
    assert.equal(first.candidatesLoading, !failDiscovery)
    slow.reject(new Error('offline'))
    const result = await pending
    assert.equal(failDiscovery ? result.discoveryError : result.candidateError, 'UNAVAILABLE')
    assert.equal(failDiscovery ? result.candidatesUpdatedAt : result.discovery, failDiscovery ? updatedAt : index)
  })

  test(`web: render first supplement while ${failDiscovery ? 'discovery' : 'candidates'} are unavailable`, async () => {
    const slow = Promise.withResolvers()
    const partial = Promise.withResolvers()
    const state = { directoryRequestId: 0, candidates: [], catalog: { registry: { updatedAt } } }
    const load = extract(site, 'async function loadKnownDirectory(', 'async function init()', {
      state, IS_DIRECTORY: true, pluginDirectoryModule: directory, catalogIndexEntries: () => [],
      renderStats() {}, renderCatalog() { if (state.directoryEntries?.length) partial.resolve() }, console: { error() {} },
      fetchDiscoveryIndex: async () => failDiscovery ? slow.promise : index,
      fetchCandidateRegistry: async () => failDiscovery ? { entries: candidates, registry: { updatedAt } } : slow.promise,
    })
    const pending = load()
    await partial.promise
    assert.equal(state.discoveryLoading, failDiscovery)
    assert.equal(state.candidatesLoading, !failDiscovery)
    slow.reject(new Error('offline'))
    await pending
    assert.equal(failDiscovery ? state.directoryLoadError : state.candidateLoadError, true)
    assert.equal(failDiscovery ? state.candidatesUpdatedAt : state.discoveryIndex, failDiscovery ? updatedAt : index)
    assert.equal(state.directoryEntries.length, 1)
  })
}
