// Service worker template. scripts/postbuild.js fills in VERSION and FILES and
// writes the result to dist/client/sw.js.
//
// - On install it stores every file in FILES (all code, styles and the shell page).
// - Every page load is answered with the stored shell page, online or offline;
//   React then renders the requested page in the browser.
// - Other requests come from the store when possible, from the network otherwise.
// - A new version waits until the page asks it to take over ("skip-waiting").

const VERSION = 'dev' /* VERSION */
const FILES = [] /* FILES */
const SHELL = '/__spa-fallback.html'
const CACHE = `toolbox-${VERSION}`

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('toolbox-') && key !== CACHE) await caches.delete(key)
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
