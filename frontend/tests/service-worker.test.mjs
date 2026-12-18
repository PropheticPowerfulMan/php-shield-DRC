import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const scope = 'https://example.test/php-shield-DRC/'
const release = 'release-test'
const cacheName = 'php-shield-rdc-' + release
const source = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8')
  .replace('__PHP_SHIELD_RELEASE__', release)
  .replace('__PHP_SHIELD_PRECACHE__', JSON.stringify(['assets/app.js', 'assets/theme.css']))

function worker({ failedUrl, htmlRelease = release } = {}) {
  const listeners = new Map()
  const storage = new Map()
  const deleted = []
  let activations = 0
  let claims = 0
  const caches = {
    async open(name) {
      if (!storage.has(name)) storage.set(name, new Map())
      const cache = storage.get(name)
      return {
        async put(url, response) { cache.set(url, response) },
        async match(url) { return cache.get(url)?.clone() },
      }
    },
    async keys() { return [...storage.keys()] },
    async delete(name) { deleted.push(name); return storage.delete(name) },
  }
  runInNewContext(source, {
    URL, Request,
    caches,
    fetch: async request => {
      const url = typeof request === 'string' ? request : request.url
      return new Response(url === scope ? '<meta content="' + htmlRelease + '">' : 'asset', {
        status: url === failedUrl ? 503 : 200,
      })
    },
    self: {
      registration: { scope },
      addEventListener: (name, listener) => listeners.set(name, listener),
      skipWaiting: async () => { activations++ },
      clients: { claim: async () => { claims++ } },
    },
  })
  async function dispatch(name, event = {}) {
    let task
    let response
    listeners.get(name)({
      ...event,
      waitUntil(value) { task = value },
      respondWith(value) { response = value },
    })
    await task
    return response && await response
  }
  return { dispatch, storage, deleted, activations: () => activations, claims: () => claims }
}

test('install downloads a complete release without activating an update', async () => {
  const app = worker()
  await app.dispatch('install')
  assert.equal(app.storage.get(cacheName).size, 3)
  assert.equal(app.activations(), 0)
})

test('failed download removes the partial release and leaves the old cache intact', async () => {
  const app = worker({ failedUrl: scope + 'assets/theme.css' })
  app.storage.set('php-shield-rdc-previous', new Map())
  await assert.rejects(app.dispatch('install'), /Incomplete release/)
  assert.equal(app.storage.has(cacheName), false)
  assert.equal(app.storage.has('php-shield-rdc-previous'), true)
  assert.equal(app.activations(), 0)
})

test('a deployment that changes mid-download is rejected', async () => {
  const app = worker({ htmlRelease: 'different-release' })
  await assert.rejects(app.dispatch('install'), /Release changed/)
  assert.equal(app.storage.has(cacheName), false)
})

test('only the explicit activation message can skip waiting', async () => {
  const app = worker()
  await app.dispatch('message', { data: { type: 'OTHER_MESSAGE' } })
  assert.equal(app.activations(), 0)
  await app.dispatch('message', { data: { type: 'ACTIVATE_UPDATE' } })
  assert.equal(app.activations(), 1)
})

test('activation cleans only PHP-SHIELD RDC release caches', async () => {
  const app = worker()
  for (const name of [cacheName, 'php-shield-rdc-previous', 'ssdc-cache', 'sigcp-cache']) {
    app.storage.set(name, new Map())
  }
  await app.dispatch('activate')
  assert.deepEqual(app.deleted, ['php-shield-rdc-previous'])
  assert.equal(app.claims(), 1)
})

test('navigation and assets can open from the prepared release offline', async () => {
  const app = worker()
  await app.dispatch('install')
  const page = await app.dispatch('fetch', { request: { method: 'GET', url: scope, mode: 'navigate' } })
  assert.match(await page.text(), /release-test/)
  const asset = await app.dispatch('fetch', { request: { method: 'GET', url: scope + 'assets/app.js', mode: 'cors' } })
  assert.equal(await asset.text(), 'asset')
})

test('PDF documents, API results and unrelated applications bypass the shell cache', async () => {
  const app = worker()
  for (const [url, mode] of [
    [scope + 'api/v1/dashboard', 'cors'],
    [scope + 'documents/guide.pdf', 'navigate'],
    [scope + 'sw.js', 'cors'],
    ['https://example.test/SIGCP/', 'navigate'],
    ['https://other.test/php-shield-DRC/', 'navigate'],
  ]) {
    const response = await app.dispatch('fetch', { request: { method: 'GET', url, mode } })
    assert.equal(response, undefined, url)
  }
})
