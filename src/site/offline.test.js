import { describe, expect, it, vi } from 'vitest'
import { megabytes, offlineState, startOffline, stopOffline } from './offline.js'

// Minimal stand-ins for the browser's service worker objects.
function fakeWorker(state) {
  const worker = new EventTarget()
  worker.state = state
  worker.become = (next) => {
    worker.state = next
    worker.dispatchEvent(new Event('statechange'))
  }
  return worker
}

function fakeContainer(registration) {
  const container = new EventTarget()
  container.getRegistration = vi.fn(async () => registration)
  container.register = vi.fn(async () => registration)
  container.say = (data) => container.dispatchEvent(Object.assign(new Event('message'), { data }))
  return container
}

describe('offlineState', () => {
  it('is off without a worker, loading while the first installs, on with an active one', async () => {
    expect(await offlineState(fakeContainer(undefined))).toBe('off')
    expect(await offlineState(fakeContainer({ installing: {}, active: null }))).toBe('loading')
    expect(await offlineState(fakeContainer({ active: {} }))).toBe('on')
  })
})

describe('startOffline', () => {
  it('registers the worker, passes its progress on and ends when it is in charge', async () => {
    const worker = fakeWorker('installing')
    const container = fakeContainer({ installing: worker })
    const onProgress = vi.fn()
    let ended = false
    const started = startOffline(container, '/sw.js', onProgress).then(() => (ended = true))
    await vi.waitFor(() => expect(container.register).toHaveBeenCalledWith('/sw.js'))

    container.say({ type: 'offline-progress', done: 20, total: 50 })
    container.say({ type: 'something else' })
    container.say(null)
    expect(onProgress.mock.calls).toEqual([[20, 50]])

    worker.become('installed')
    worker.become('activating')
    await Promise.resolve()
    expect(ended).toBe(false)
    worker.become('activated')
    await started
    expect(ended).toBe(true)

    // Nothing is listened for afterwards.
    container.say({ type: 'offline-progress', done: 50, total: 50 })
    expect(onProgress).toHaveBeenCalledOnce()
  })

  it('ends at once when the worker is already in charge', async () => {
    const container = fakeContainer({
      installing: null,
      waiting: null,
      active: fakeWorker('activated'),
    })
    await expect(startOffline(container, '/sw.js', vi.fn())).resolves.toBeUndefined()
  })

  it('waits for a worker that has installed and is about to take charge', async () => {
    const worker = fakeWorker('installed')
    const started = startOffline(
      fakeContainer({ installing: null, waiting: worker }),
      '/sw.js',
      vi.fn(),
    )
    await Promise.resolve()
    worker.become('activated')
    await expect(started).resolves.toBeUndefined()
  })

  it('fails when the download fails, and stops listening', async () => {
    const worker = fakeWorker('installing')
    const container = fakeContainer({ installing: worker })
    const onProgress = vi.fn()
    const started = startOffline(container, '/sw.js', onProgress)
    await vi.waitFor(() => expect(container.register).toHaveBeenCalled())
    worker.become('redundant')
    await expect(started).rejects.toThrow('The download did not finish.')
    container.say({ type: 'offline-progress', done: 1, total: 2 })
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('fails when the worker cannot be registered', async () => {
    const container = fakeContainer()
    container.register = vi.fn().mockRejectedValue(new Error('no script'))
    await expect(startOffline(container, '/sw.js', vi.fn())).rejects.toThrow('no script')
  })
})

describe('stopOffline', () => {
  const fakeStores = (names) => {
    const stores = new Set(names)
    return { stores, keys: async () => [...stores], delete: async (name) => stores.delete(name) }
  }

  it('removes the worker and deletes its stores, and only its own', async () => {
    const registration = { unregister: vi.fn(async () => true) }
    const stores = fakeStores(['toolbox-v1', 'toolbox-v2', 'something-else'])
    await stopOffline(fakeContainer(registration), stores)
    expect(registration.unregister).toHaveBeenCalledOnce()
    expect([...stores.stores]).toEqual(['something-else'])
  })

  it('deletes what is left when there is no worker any more', async () => {
    const stores = fakeStores(['toolbox-v1'])
    await stopOffline(fakeContainer(undefined), stores)
    expect([...stores.stores]).toEqual([])
  })
})

describe('megabytes', () => {
  it('writes bytes as megabytes with one decimal', () => {
    expect(megabytes(0)).toBe('0.0')
    expect(megabytes(1258291)).toBe('1.2')
    expect(megabytes(3782656)).toBe('3.6')
  })
})
