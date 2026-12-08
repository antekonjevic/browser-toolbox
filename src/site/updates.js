// Service worker registration and the "new version available" handshake.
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

/** Registers the service worker and starts watching for updates. */
export async function registerServiceWorker(container, url, onUpdate, reload) {
  const registration = await container.register(url)
  watchForUpdates(registration, container, onUpdate, reload)
  return registration
}
