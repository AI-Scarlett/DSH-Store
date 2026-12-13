import assert from 'node:assert/strict'
import test from 'node:test'
import { registerManagerRoutes, registerInventoryRoute } from '../src/panel.mjs'
function response() { return { status: null, body: '', writeHead(s) { this.status = s }, end(s) { this.body = s } } }
test('legacy Host auth decisions remain fail-closed for every manager route', async () => {
  for (const decision of [401, 403, null, false, 500, 'allow']) {
    const routes = []; let calls = 0
    registerManagerRoutes({ register: route => routes.push(route) }, { connection: { admit(req) { calls++; assert.equal(req.headers.cookie, 'fixture'); return typeof decision === 'number' ? { rejection: decision } : decision } } })
    for (const route of routes) {
      const res = response()
      await route.handler({ method: 'POST', headers: { cookie: 'fixture', host: '127.0.0.1', origin: 'http://127.0.0.1', 'x-dsh-safe-intent': 'execute' } }, res)
      assert.equal(res.status, decision === 401 || decision === 403 ? decision : 503)
      assert.ok(!res.body.includes('fixture'))
    }
    assert.equal(calls, routes.length)
  }
})
test('missing authority and authority errors fail closed, including legacy inventory registration', async () => {
  for (const options of [{}, { connection: { admit() { throw new Error('SECRET') } } }]) {
    const routes = []
    registerInventoryRoute({ register: route => routes.push(route) }, options)
    const res = response(); await routes[0].handler({}, res)
    assert.equal(res.status, 503); assert.ok(!res.body.includes('SECRET'))
  }
})
test('current Host passes its admitted Peer without re-authenticating request headers', async () => {
  const routes = []
  registerManagerRoutes({ register: route => routes.push(route) }, { connection: { admit() { throw new Error('must not re-authenticate') } } })
  const res = response()
  await routes[0].handler({ method: 'DELETE', headers: { host: '127.0.0.1' } }, res, { principal: { kind: 'owner' } })
  assert.equal(res.status, 405)
})
