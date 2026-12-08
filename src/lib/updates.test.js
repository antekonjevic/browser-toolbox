import { describe, expect, it, vi } from 'vitest'
import { registerServiceWorker, watchForUpdates } from './updates.js'

// Minimal stand-ins for the browser's service worker objects.
function fakeWorker(state = 'installing') {
  const worker = new EventTarget()
  worker.state = state
  worker.postMessage = vi.fn()
  worker.become = (next) => {
    worker.state = next
    worker.dispatchEvent(new Event('statechange'))
  }
  return worker
}

function fakeContainer({ controlled }) {
  const container = new EventTarget()
  container.controller = controlled ? {} : null
  return container
}

function fakeRegistration({ waiting = null } = {}) {
  const registration = new EventTarget()
  registration.waiting = waiting
  registration.installing = null
  registration.startInstall = (worker) => {
    registration.installing = worker
    registration.dispatchEvent(new Event('updatefound'))
  }
  return registration
}

describe('watchForUpdates', () => {
  it('offers an update that is already waiting', () => {
    const waiting = fakeWorker('installed')
    const onUpdate = vi.fn()
    watchForUpdates(fakeRegistration({ waiting }), fakeContainer({ controlled: true }), onUpdate)
    expect(onUpdate).toHaveBeenCalledOnce()
  })

  it('offers an update once a new version finishes installing', () => {
    const registration = fakeRegistration()
    const onUpdate = vi.fn()
    watchForUpdates(registration, fakeContainer({ controlled: true }), onUpdate)

    const worker = fakeWorker()
    registration.startInstall(worker)
    expect(onUpdate).not.toHaveBeenCalled()
    worker.become('installed')
    expect(onUpdate).toHaveBeenCalledOnce()
  })

  it('stays quiet on the first install, when no older version controls the page', () => {
    const registration = fakeRegistration({ waiting: fakeWorker('installed') })
    const onUpdate = vi.fn()
    watchForUpdates(registration, fakeContainer({ controlled: false }), onUpdate)

    const worker = fakeWorker()
    registration.startInstall(worker)
    worker.become('installed')
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('ignores an update event without an installing worker', () => {
    const registration = fakeRegistration()
    const onUpdate = vi.fn()
    watchForUpdates(registration, fakeContainer({ controlled: true }), onUpdate)
    registration.dispatchEvent(new Event('updatefound'))
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('applying tells the waiting worker to take over, then reloads once it has', () => {
    const waiting = fakeWorker('installed')
    const container = fakeContainer({ controlled: true })
    const reload = vi.fn()
    let apply
    watchForUpdates(fakeRegistration({ waiting }), container, (fn) => (apply = fn), reload)

    apply()
    expect(waiting.postMessage).toHaveBeenCalledWith('skip-waiting')
    expect(reload).not.toHaveBeenCalled()

    container.dispatchEvent(new Event('controllerchange'))
    container.dispatchEvent(new Event('controllerchange'))
    expect(reload).toHaveBeenCalledOnce()
  })
})

describe('registerServiceWorker', () => {
  it('registers the worker and watches it for updates', async () => {
    const registration = fakeRegistration({ waiting: fakeWorker('installed') })
    const container = fakeContainer({ controlled: true })
    container.register = vi.fn().mockResolvedValue(registration)
    const onUpdate = vi.fn()

    await expect(registerServiceWorker(container, '/sw.js', onUpdate)).resolves.toBe(registration)
    expect(container.register).toHaveBeenCalledWith('/sw.js')
    expect(onUpdate).toHaveBeenCalledOnce()
  })
})
