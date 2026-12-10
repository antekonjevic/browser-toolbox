import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import { serviceWorkerSource } from './site-files.js'

const template = await readFile(new URL('./sw-template.js', import.meta.url), 'utf8')
const ORIGIN = 'https://site.test'

// Stand-ins for the browser's stores: names → addresses → what was stored.
function fakeCaches(start = {}) {
  const stores = new Map(
    Object.entries(start).map(([name, files]) => [name, new Map(Object.entries(files))]),
  )
  const address = (request) => (typeof request === 'string' ? request : request.url)
  return {
    stores,
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    match: async (request, { cacheName }) => stores.get(cacheName)?.get(address(request)),
    open: async (name) => {
      if (!stores.has(name)) stores.set(name, new Map())
      const files = stores.get(name)
      return {
        match: async (file) => files.get(file),
        put: async (file, response) => files.set(file, response),
      }
    },
  }
}

const answer = (file) => ({ ok: true, status: 200, from: `network ${file}` })

/** Runs the worker as the build writes it, and returns what it listens for. */
function startWorker({ files, caches, fetch, version = 'v2' }) {
  const listeners = {}
  const page = { postMessage: vi.fn() }
  const self = {
    addEventListener: (type, listener) => (listeners[type] = listener),
    clients: { matchAll: vi.fn(async () => [page]), claim: vi.fn() },
    skipWaiting: vi.fn(),
  }
  const source = serviceWorkerSource(template, { version, files })
  new Function('self', 'caches', 'fetch', 'location', source)(self, caches, fetch, {
    origin: ORIGIN,
  })
  const during = async (type) => {
    let work
    listeners[type]({ waitUntil: (promise) => (work = promise) })
    await work
  }
  return {
    listeners,
    page,
    self,
    install: () => during('install'),
    activate: () => during('activate'),
  }
}

const SHELL = '/__spa-fallback.html'

describe('service worker, install', () => {
  it('stores every file and says how far it is after each batch', async () => {
    const files = Array.from({ length: 45 }, (_, i) => [`/assets/f${i}.js`, 100])
    const caches = fakeCaches()
    const fetch = vi.fn(async (file) => answer(file))
    const worker = startWorker({ files, caches, fetch })
    await worker.install()

    expect([...caches.stores.get('toolbox-v2').keys()]).toEqual(files.map(([file]) => file))
    expect(fetch).toHaveBeenCalledTimes(45)
    expect(worker.page.postMessage.mock.calls.map(([message]) => message)).toEqual([
      { type: 'offline-progress', done: 2000, total: 4500 },
      { type: 'offline-progress', done: 4000, total: 4500 },
      { type: 'offline-progress', done: 4500, total: 4500 },
    ])
    expect(worker.self.clients.matchAll).toHaveBeenCalledWith({
      type: 'window',
      includeUncontrolled: true,
    })
  })

  it('copies hashed files from an older version and fetches the shell fresh', async () => {
    const caches = fakeCaches({
      'other-store': { '/assets/new.js': 'not ours' },
      'toolbox-v1': { '/assets/same.js': 'copy of same', [SHELL]: 'old shell' },
    })
    const fetch = vi.fn(async (file) => answer(file))
    const worker = startWorker({
      files: [
        ['/assets/same.js', 10],
        ['/assets/new.js', 10],
        [SHELL, 10],
      ],
      caches,
      fetch,
    })
    await worker.install()

    const stored = caches.stores.get('toolbox-v2')
    expect(stored.get('/assets/same.js')).toBe('copy of same')
    expect(stored.get('/assets/new.js').from).toBe('network /assets/new.js')
    expect(stored.get(SHELL).from).toBe(`network ${SHELL}`)
    expect(Object.fromEntries(fetch.mock.calls)).toEqual({
      '/assets/new.js': { cache: 'default' },
      [SHELL]: { cache: 'reload' },
    })
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('tries a failed file a second time', async () => {
    const caches = fakeCaches()
    const fetch = vi
      .fn(async (file) => answer(file))
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce({ ok: false, status: 503 })
    const worker = startWorker({
      files: [
        ['/assets/a.js', 1],
        ['/assets/b.js', 1],
      ],
      caches,
      fetch,
    })
    await worker.install()
    expect([...caches.stores.get('toolbox-v2').keys()].sort()).toEqual([
      '/assets/a.js',
      '/assets/b.js',
    ])
    expect(fetch).toHaveBeenCalledTimes(4)
  })

  it('fails when a file fails twice, keeps what arrived and goes on from there next time', async () => {
    const caches = fakeCaches()
    const broken = vi.fn(async (file) => {
      if (file === '/assets/b.js') return { ok: false, status: 404 }
      return answer(file)
    })
    const files = [
      ['/assets/a.js', 1],
      ['/assets/b.js', 1],
    ]
    const first = startWorker({ files, caches, fetch: broken })
    await expect(first.install()).rejects.toThrow('/assets/b.js: 404')
    expect([...caches.stores.get('toolbox-v2').keys()]).toEqual(['/assets/a.js'])
    expect(first.page.postMessage).not.toHaveBeenCalled()

    const fetch = vi.fn(async (file) => answer(file))
    const second = startWorker({ files, caches, fetch })
    await second.install()
    expect(fetch.mock.calls.map(([file]) => file)).toEqual(['/assets/b.js'])
    expect(second.page.postMessage).toHaveBeenCalledWith({
      type: 'offline-progress',
      done: 2,
      total: 2,
    })
  })
})

describe('service worker, after install', () => {
  it('deletes the stores of older versions and takes over the open pages', async () => {
    const caches = fakeCaches({ 'toolbox-v1': {}, 'toolbox-v2': {}, 'other-store': {} })
    const worker = startWorker({ files: [], caches, fetch: vi.fn() })
    await worker.activate()
    expect([...caches.stores.keys()]).toEqual(['toolbox-v2', 'other-store'])
    expect(worker.self.clients.claim).toHaveBeenCalledOnce()
  })

  it('takes over at once only when the page says so', () => {
    const worker = startWorker({ files: [], caches: fakeCaches(), fetch: vi.fn() })
    worker.listeners.message({ data: 'something else' })
    expect(worker.self.skipWaiting).not.toHaveBeenCalled()
    worker.listeners.message({ data: 'skip-waiting' })
    expect(worker.self.skipWaiting).toHaveBeenCalledOnce()
  })

  function answerTo(worker, request) {
    let response = 'left to the browser'
    worker.listeners.fetch({ request, respondWith: (promise) => (response = promise) })
    return response
  }
  const get = (path, mode = 'no-cors') => ({ method: 'GET', url: ORIGIN + path, mode })

  it('answers every page address with the stored shell', async () => {
    const caches = fakeCaches({ 'toolbox-v2': { [SHELL]: 'the shell' } })
    const fetch = vi.fn(async () => 'from the network')
    const worker = startWorker({ files: [], caches, fetch })
    expect(await answerTo(worker, get('/base64-encode/', 'navigate'))).toBe('the shell')
    expect(await answerTo(worker, get('/', 'navigate'))).toBe('the shell')
    // A file that is opened as a page is not a page address.
    expect(await answerTo(worker, get('/robots.txt', 'navigate'))).toBe('from the network')
  })

  it('answers files from the store, and from the network what is not stored', async () => {
    const file = ORIGIN + '/assets/a.js'
    const caches = fakeCaches({ 'toolbox-v2': { [file]: 'stored a' } })
    const fetch = vi.fn(async () => 'from the network')
    const worker = startWorker({ files: [], caches, fetch })
    expect(await answerTo(worker, get('/assets/a.js'))).toBe('stored a')
    expect(await answerTo(worker, get('/assets/b.js'))).toBe('from the network')
    // Without a stored shell, as after the store was deleted, pages come from the network.
    expect(await answerTo(worker, get('/base64-encode/', 'navigate'))).toBe('from the network')
  })

  it('leaves other sites and requests that send something alone', () => {
    const worker = startWorker({ files: [], caches: fakeCaches(), fetch: vi.fn() })
    expect(
      answerTo(worker, { method: 'GET', url: 'https://example.com/a.js', mode: 'no-cors' }),
    ).toBe('left to the browser')
    expect(answerTo(worker, { ...get('/assets/a.js'), method: 'POST' })).toBe('left to the browser')
  })
})
