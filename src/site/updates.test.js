import { describe, expect, it, vi } from 'vitest'
import { checkWhenSeen, watchForUpdates, watchInstalled } from './updates.js'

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

describe('checkWhenSeen', () => {
  function seenLater() {
    const registration = { update: vi.fn(async () => {}) }
    const doc = new EventTarget()
    doc.visibilityState = 'visible'
    const clock = { now: 0 }
    checkWhenSeen(registration, doc, () => clock.now)
    const show = (state, minutes) => {
      clock.now = minutes * 60 * 1000
      doc.visibilityState = state
      doc.dispatchEvent(new Event('visibilitychange'))
    }
    return { registration, show }
  }

  it('looks for a new version when the tab is seen again after an hour', () => {
    const { registration, show } = seenLater()
    show('hidden', 10)
    show('visible', 59)
    expect(registration.update).not.toHaveBeenCalled()
    show('hidden', 61)
    expect(registration.update).not.toHaveBeenCalled()
    show('visible', 62)
    expect(registration.update).toHaveBeenCalledOnce()
  })

  it('looks at most once an hour, and a failed look is no error', () => {
    const { registration, show } = seenLater()
    registration.update.mockRejectedValue(new TypeError('offline'))
    show('visible', 60)
    show('visible', 90)
    show('visible', 119)
    expect(registration.update).toHaveBeenCalledOnce()
    show('visible', 120)
    expect(registration.update).toHaveBeenCalledTimes(2)
  })
})

describe('watchInstalled', () => {
  it('does nothing where offline use is off', async () => {
    const container = fakeContainer({ controlled: false })
    container.getRegistration = vi.fn(async () => undefined)
    container.register = vi.fn()
    await expect(watchInstalled(container, '/sw.js', vi.fn())).resolves.toBeNull()
    expect(container.register).not.toHaveBeenCalled()
  })

  it('looks for a new version, watches for updates and looks again when the tab is seen', async () => {
    const registration = fakeRegistration({ waiting: fakeWorker('installed') })
    registration.update = vi.fn(async () => {})
    const container = fakeContainer({ controlled: true })
    container.getRegistration = vi.fn(async () => registration)
    container.register = vi.fn().mockResolvedValue(registration)
    const onUpdate = vi.fn()
    const doc = new EventTarget()
    doc.visibilityState = 'visible'
    vi.useFakeTimers({ now: 0 })

    await expect(watchInstalled(container, '/sw.js', onUpdate, vi.fn(), doc)).resolves.toBe(
      registration,
    )
    expect(container.register).toHaveBeenCalledWith('/sw.js')
    expect(onUpdate).toHaveBeenCalledOnce()

    vi.setSystemTime(2 * 60 * 60 * 1000)
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(registration.update).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })
})
