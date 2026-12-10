// The "new version available" handshake of the service worker.
// The worker itself is generated from scripts/sw-template.js.

/**
 * Calls onUpdate(apply) when a new version has been downloaded and is waiting.
 * apply() tells the waiting worker to take over, then reloads the page once
 * it has. Nothing happens on the very first install, when no older version
 * controls the page.
 */
export function watchForUpdates(registration, container, onUpdate, reload) {
  const offer = (worker) =>
    onUpdate(() => {
      container.addEventListener('controllerchange', () => reload(), { once: true })
      worker.postMessage('skip-waiting')
    })

  if (registration.waiting && container.controller) offer(registration.waiting)

  registration.addEventListener('updatefound', () => {
    const worker = registration.installing
    if (!worker) return
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && container.controller) offer(worker)
    })
  })
}

const HOUR = 60 * 60 * 1000

/**
 * Looks for a new version when the tab is looked at again, at most once an
 * hour. A browser looks by itself only when a page is loaded, and moving
 * between tools loads none, so a tab that stays open would never hear of one.
 */
export function checkWhenSeen(registration, doc, now = Date.now) {
  let last = now()
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState !== 'visible' || now() - last < HOUR) return
    last = now()
    registration.update().catch(() => {})
  })
}

/**
 * Where offline use is on, looks for a new version of the service worker and
 * starts watching for updates. Does nothing where it is off: the worker is
 * registered only by the visitor's own switch (offline.js).
 */
export async function watchInstalled(container, url, onUpdate, reload, doc) {
  if (!(await container.getRegistration())) return null
  const registration = await container.register(url)
  watchForUpdates(registration, container, onUpdate, reload)
  checkWhenSeen(registration, doc)
  return registration
}
