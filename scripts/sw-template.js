// Service worker template. scripts/postbuild.js fills in VERSION and FILES and
// writes the result to dist/client/sw.js. A page registers the worker only
// when its visitor switches offline use on; switching it off removes the
// worker and its store.
//
// - On install it stores every file in FILES (all code, styles and the shell
//   page) and tells the open pages how far it is. A file with a hashed name
//   that an older version has stored is copied from there. The rest is fetched
//   a few at a time, each tried twice. If a file still fails, the install
//   fails, and what has arrived stays stored: the next try goes on from there.
// - Every page load is answered with the stored shell page, online or offline;
//   React then renders the requested page in the browser.
// - Other requests come from the store when possible, from the network otherwise.
// - A new version waits until the page asks it to take over ("skip-waiting").

const VERSION = 'dev' /* VERSION */
// [address, bytes] of every file to store.
const FILES = [] /* FILES */
const SHELL = '/__spa-fallback.html'
const PREFIX = 'toolbox-'
const CACHE = `${PREFIX}${VERSION}`
const AT_A_TIME = 20

// Files under /assets/ carry a hash of their content in the name, so the same
// address always holds the same file.
const neverChanges = (file) => file.startsWith('/assets/')

async function tell(message) {
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const page of pages) page.postMessage(message)
}

/** The file as an older version stored it, if its address never changes. */
async function olderCopy(file) {
  if (!neverChanges(file)) return undefined
  for (const key of await caches.keys()) {
    if (!key.startsWith(PREFIX) || key === CACHE) continue
    const copy = await caches.match(file, { cacheName: key })
    if (copy) return copy
  }
  return undefined
}

async function download(file) {
  // The shell keeps its address from version to version, so the browser's own
  // copy of it is not trusted.
  const response = await fetch(file, { cache: neverChanges(file) ? 'default' : 'reload' })
  if (!response.ok) throw new Error(`${file}: ${response.status}`)
  return response
}

async function store(cache, file) {
  if (await cache.match(file)) return
  const copy = await olderCopy(file)
  await cache.put(file, copy ?? (await download(file).catch(() => download(file))))
}

async function storeEverything() {
  const cache = await caches.open(CACHE)
  const total = FILES.reduce((sum, [, bytes]) => sum + bytes, 0)
  let done = 0
  for (let start = 0; start < FILES.length; start += AT_A_TIME) {
    const batch = FILES.slice(start, start + AT_A_TIME)
    await Promise.all(batch.map(([file]) => store(cache, file)))
    done += batch.reduce((sum, [, bytes]) => sum + bytes, 0)
    await tell({ type: 'offline-progress', done, total })
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(storeEverything())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting()
})

// Page addresses (no file extension) get the shell; files such as robots.txt don't.
const isPageAddress = (url) => !url.pathname.slice(url.pathname.lastIndexOf('/') + 1).includes('.')

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return

  if (request.mode === 'navigate' && isPageAddress(url)) {
    event.respondWith(
      caches.match(SHELL, { cacheName: CACHE }).then((shell) => shell ?? fetch(request)),
    )
    return
  }

  event.respondWith(
    caches.match(request, { cacheName: CACHE }).then((stored) => stored ?? fetch(request)),
  )
})
