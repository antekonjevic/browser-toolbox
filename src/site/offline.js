// Offline use, which the visitor switches on and off. The service worker's
// registration is the state: nothing else is kept about the choice. The
// worker itself is generated from scripts/sw-template.js.

// The names of the worker's stores start with this.
const STORE_PREFIX = 'toolbox-'

/**
 * 'on' when the site is stored, 'loading' while the first download is still
 * running (the page was loaded again in the middle of it), else 'off'.
 */
export async function offlineState(container) {
  const registration = await container.getRegistration()
  if (!registration) return 'off'
  return registration.active ? 'on' : 'loading'
}

/**
 * Registers the worker and waits until it has stored every file and is in
 * charge. While it downloads, onProgress(done, total) is called with bytes.
 * Rejects when the download fails or is stopped.
 */
export async function startOffline(container, url, onProgress) {
  const hear = ({ data }) => {
    if (data?.type === 'offline-progress') onProgress(data.done, data.total)
  }
  container.addEventListener('message', hear)
  try {
    const registration = await container.register(url)
    const worker = registration.installing ?? registration.waiting ?? registration.active
    await new Promise((resolve, reject) => {
      const look = () => {
        if (worker.state === 'activated') resolve()
        else if (worker.state === 'redundant') reject(new Error('The download did not finish.'))
        else return
        worker.removeEventListener('statechange', look)
      }
      worker.addEventListener('statechange', look)
      look()
    })
  } finally {
    container.removeEventListener('message', hear)
  }
}

/** Removes the worker and deletes everything it stored. */
export async function stopOffline(container, stores) {
  const registration = await container.getRegistration()
  await registration?.unregister()
  for (const name of await stores.keys()) {
    if (name.startsWith(STORE_PREFIX)) await stores.delete(name)
  }
}

/** Bytes as megabytes with one decimal: 1258291 is "1.2". */
export const megabytes = (bytes) => (bytes / 1024 / 1024).toFixed(1)
