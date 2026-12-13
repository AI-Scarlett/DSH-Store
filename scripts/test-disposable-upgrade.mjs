import { execFile, spawn } from 'node:child_process'
import { request as httpRequest } from 'node:http'
import { mkdtemp, rm, mkdir, readFile } from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { createServer } from 'node:net'
import assert from 'node:assert/strict'
const cli = resolve(process.argv[2])
const buildRoot = process.argv[3] ? resolve(process.argv[3]) : null
const managerSpec = process.env.DSH_TEST_PLUGIN_SPEC ?? `file:${resolve('.')}`
const managerManifest = JSON.parse(await readFile(resolve('package.json'), 'utf8'))
const testDshVersion = process.env.DSH_VERSION
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(testDshVersion ?? '')) throw new Error('exact DSH_VERSION is required for the disposable matrix')
// Keep file dependencies on the fixture drive: pnpm 10 on Windows cannot
// resolve the cross-drive file-source layout. This remains a disposable sibling.
const root = await mkdtemp(join(dirname(resolve('.')), 'store-e3-'))
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/TOKEN|SECRET|PASSWORD|API_KEY/i.test(key)))
Object.assign(env, { DSH_HOME: join(root, 'home'), DSH_AGENTS_HOME: join(root, 'agents'), DSH_TELEMETRY_DISABLED: '1', npm_config_cache: join(root, 'cache'), CI: 'true' })
const run = args => new Promise((resolveRun, reject) => execFile(process.execPath, [cli, ...args], { cwd: root, env, timeout: 180000, maxBuffer: 6 * 1024 * 1024 }, (error, stdout, stderr) => {
  if (error) {
    const output = `${String(stdout)}\n${String(stderr)}`
      .replaceAll(root, '<temporary-profile>')
      .replaceAll(process.env.RUNNER_TEMP ?? '\0', '<runner-temp>')
      .replaceAll(process.env.GITHUB_WORKSPACE ?? '\0', '<workspace>')
      .replace(/(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})/g, '<redacted-token>')
      .replace(/https?:\/\/[^\s]+/g, '<redacted-url>')
      .split(/\r?\n/).filter(line => line.trim() !== '').slice(-8).join(' | ').slice(-1200)
    return reject(Object.assign(new Error('Official CLI failed'), {
      exitCode: error.code,
      codes: [...new Set((String(stdout) + String(stderr)).match(/\b(?:ERR_[A-Z0-9_]+|ENOENT|EPERM|EACCES|EBUSY|ENOSPC|EINVAL)\b/g) ?? [])],
      stage: args.slice(0, 4).join(' '), output,
    }))
  }
  resolveRun(stdout)
}))
let child
try {
  await mkdir(env.DSH_HOME, { recursive: true })
  const baselineConfig = await run(['--profile', 'web', '--dump-config'])
  // The Store is the plugin under test. Grant this exact version only inside
  // the disposable DSH_HOME so unknown host releases can be exercised without
  // changing the shipped compatibility declaration.
  await run(['plugin', '--profile', 'web', 'allow-version', `${managerManifest.name}@${managerManifest.version}`, '--dsh-version', testDshVersion, '--accept-risk'])
  await run(['plugin', '--profile', 'web', 'add', '--ignore-scripts', '--config.auto-install-peers=false', managerSpec])
  if (buildRoot) await run(['plugin', '--profile', 'web', 'add', '--ignore-scripts', `file:${buildRoot}`])
  const config = await run(['--profile', 'web', '--dump-config'])
  assert.ok(config.includes('dsh-safe-plugin-manager'))
  if (buildRoot) assert.ok(config.includes('dsh-build-plugin-skill-provider'))
  const server = createServer(); await new Promise(done => server.listen(0, '127.0.0.1', done))
  const port = server.address().port; await new Promise(done => server.close(done))
  child = spawn(process.execPath, [cli, 'web', '--no-open', '--port', String(port)], { cwd: root, env, stdio: ['ignore','pipe','pipe'] })
  const launch = await new Promise((done, reject) => {
    let buffer = ''; const timer = setTimeout(() => reject(new Error('startup-timeout')), 90000)
    function append(chunk) {
      buffer = (buffer + chunk.toString()).slice(-65536)
      const match = /dsh web: (http:\/\/[^\s]+)/.exec(buffer)
      if (match) { clearTimeout(timer); done(match[1]); buffer = '' }
    }
    child.stdout.on('data', append); child.stderr.on('data', append)
    child.once('error', () => { clearTimeout(timer); reject(new Error('startup-spawn-failed')) })
    child.once('exit', code => { clearTimeout(timer); reject(new Error(`startup-exited-${code}`)) })
  })
  const base = `http://127.0.0.1:${port}`
  const authorityHost = new URL(launch).host
  // Fetch forbids overriding Host and silently rewrites it to the socket URL,
  // which is invalid when the signed DSH cookie is audience-bound to the
  // printed launch URL's authority. Use Node's HTTP client to preserve Host.
  const request = (path, cookie, method = 'POST') => new Promise((resolveRequest, rejectRequest) => {
    const request = httpRequest({ hostname: '127.0.0.1', port, path, method, headers: {
      host: authorityHost,
      'content-type': 'application/json',
      ...(cookie ? { cookie } : {}),
      ...(method === 'POST' ? { 'content-length': '2' } : {}),
    }, timeout: 60000 }, response => {
      const chunks = []
      response.on('data', chunk => chunks.push(chunk))
      response.on('end', () => resolveRequest({ status: response.statusCode, headers: response.headers, json: async () => JSON.parse(Buffer.concat(chunks).toString('utf8')) }))
    })
    request.on('timeout', () => request.destroy(new Error('request-timeout')))
    request.on('error', rejectRequest)
    if (method === 'POST') request.end('{}')
    else request.end()
  })
  const denied = await request('/api2/dsh-safe-plugin-manager/runtime'); assert.equal(denied.status, 401)
  // The printed application URL has already exchanged the root launch token
  // for the session cookie in the browser. API tests must use the authenticated
  // /connect exchange, not the index URL (which intentionally no longer mints a
  // cookie by replaying a root query token).
  const connectUrl = new URL('/connect', launch)
  connectUrl.searchParams.set('token', new URL(launch).searchParams.get('token') ?? '')
  const login = await fetch(connectUrl, { redirect: 'manual', headers: { host: new URL(launch).host }, signal: AbortSignal.timeout(10000) })
  assert.equal(login.status, 302)
  const cookies = login.headers.getSetCookie().map(value => value.split(';')[0])
  assert.equal(cookies.length, 1, 'connect must issue exactly one session cookie')
  const cookie = cookies.join('; ')
  let runtime
  for (let attempt=0; attempt<15; attempt++) {
    const res = await request('/api2/dsh-safe-plugin-manager/runtime', cookie)
    if (res.status === 200) { runtime = await res.json(); break }
    if (res.status >= 400) {
      const failure = await res.json().catch(() => null)
      throw new Error(`runtime route rejected authenticated request: HTTP ${res.status} (${failure?.error?.code ?? 'unknown'})`)
    }
    await new Promise(done => setTimeout(done, 500))
  }
  assert.equal(runtime?.ok, true, 'runtime endpoint must return a successful envelope'); assert.equal(runtime.value.profile, 'web'); assert.ok(runtime.value.bootId)
  const inventory = await request('/api2/dsh-safe-plugin-manager/inventory', cookie); assert.equal(inventory.status, 200)
  const data = await inventory.json(); assert.ok(data.value.plugins.some(item => item.packageName === 'dsh-safe-plugin-manager'))
  const operations = await request('/api2/dsh-safe-plugin-manager/operations', cookie, 'GET'); assert.equal(operations.status, 200)
  const forged = await fetch(base + '/api2/dsh-safe-plugin-manager/runtime', { method: 'POST', headers: { cookie, origin: 'https://evil.invalid', 'content-type': 'application/json' }, body: '{}' }); assert.equal(forged.status, 403)
  const client = await request('/api2/dsh-safe-plugin-manager/activation', cookie); assert.equal(client.status, 200)
  child.kill('SIGTERM'); await new Promise(done => child.once('exit', done)); child = null
  await run(['plugin', '--profile', 'web', 'remove', 'dsh-safe-plugin-manager'])
  const after = await run(['--profile', 'web', '--dump-config']); assert.ok(!after.includes('name: dsh-safe-plugin-manager'))
  assert.equal(after, baselineConfig, 'uninstall must restore the exact pre-install Profile composition')
  console.log(JSON.stringify({ status: 'passed', cliVersion: (await run(['--version'])).trim(), install: true, dumpConfig: true, startup: true, unauthenticated: 401, authenticated: 200, crossOrigin: 403, journal: true, activation: true, uninstall: true, buildBundle: Boolean(buildRoot), realProfile: 'unchanged' }))
} catch (error) {
  console.error(JSON.stringify({ status: 'failed', message: error.message, stage: error.stage, exitCode: error.exitCode, codes: error.codes, output: error.output })); process.exitCode = 1
} finally {
  if (child && child.exitCode === null) { child.kill('SIGKILL'); await new Promise(done => child.once('exit', done)) }
  await rm(root, { recursive: true, force: true })
}
