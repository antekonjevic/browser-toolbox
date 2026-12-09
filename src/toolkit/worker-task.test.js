import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeWorkerClass } from '../../tests/fake-worker.js'
import { ToolError } from './tool-error.js'
import { inWorker, serveWorker } from './worker-task.js'

const SLOW = 'That took too long.'
const never = new Promise(() => {})
/** Lets the messages that are on their way arrive. */
const settle = () => vi.advanceTimersByTimeAsync(0)

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('serveWorker', () => {
  const serve = (run) => {
    const scope = { posted: [], postMessage: (data) => scope.posted.push(data) }
    scope.addEventListener = (type, listener) => {
      expect(type).toBe('message')
      scope.receive = (data) => listener({ data })
    }
    serveWorker(run, scope)
    return scope
  }

  it('says when it is ready, then answers every message', async () => {
    const scope = serve((a, b) => a + b)
    expect(scope.posted).toEqual([{ ready: true }])
    await scope.receive([2, 3])
    await scope.receive(['a', 'b'])
    expect(scope.posted.slice(1)).toEqual([{ value: 5 }, { value: 'ab' }])
  })

  it('waits for work that gives a promise', async () => {
    const scope = serve(async (text) => text.toUpperCase())
    await scope.receive(['abc'])
    expect(scope.posted[1]).toEqual({ value: 'ABC' })
  })

  it('passes an error on as its name and message', async () => {
    const scope = serve((kind) => {
      throw kind === 'tool' ? new ToolError('Not like that.') : new TypeError('A bug.')
    })
    await scope.receive(['tool'])
    await scope.receive(['other'])
    expect(scope.posted.slice(1)).toEqual([
      { error: { name: 'ToolError', message: 'Not like that.' } },
      { error: { name: 'TypeError', message: 'A bug.' } },
    ])
  })
})

describe('inWorker', () => {
  const setup = (run, limit = 2000) => {
    const Fake = fakeWorkerClass(run)
    const call = inWorker(() => new Fake(), { limit, slow: SLOW })
    return { Fake, call }
  }

  it('starts no worker until it is called', () => {
    const { Fake } = setup((x) => x)
    expect(Fake.made).toHaveLength(0)
  })

  it('gives the answer of the worker, and keeps the worker for the next call', async () => {
    const { Fake, call } = setup((a, b) => a * b)
    await expect(call(6, 7)).resolves.toBe(42)
    await expect(call(2, 3)).resolves.toBe(6)
    expect(Fake.made).toHaveLength(1)
    // A finished call leaves no clock running.
    expect(vi.getTimerCount()).toBe(0)
  })

  it('fails with the ToolError of the work, and with a plain error for a bug', async () => {
    const { call } = setup((kind) => {
      throw kind === 'tool' ? new ToolError('Not like that.') : new TypeError('A bug.')
    })
    const tool = await call('tool').catch((error) => error)
    expect(tool).toBeInstanceOf(ToolError)
    expect(tool.message).toBe('Not like that.')
    const bug = await call('bug').catch((error) => error)
    expect(bug).not.toBeInstanceOf(ToolError)
    expect(bug.message).toBe('A bug.')
  })

  it('stops work that runs past the limit, and starts a new worker for the next call', async () => {
    const { Fake, call } = setup((x) => (x === 'hang' ? never : x))
    const hung = call('hang').catch((error) => error)
    await vi.advanceTimersByTimeAsync(1999)
    expect(Fake.made[0].stopped).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(Fake.made[0].stopped).toBe(true)
    const error = await hung
    expect(error).toBeInstanceOf(ToolError)
    expect(error.message).toBe(SLOW)

    await expect(call('fine')).resolves.toBe('fine')
    expect(Fake.made).toHaveLength(2)
  })

  it('counts the time from when the worker is ready', async () => {
    // A worker that takes its time to load: nothing it posts arrives yet.
    const posts = []
    const listeners = {}
    const slowStart = {
      addEventListener: (type, listener) => (listeners[type] = listener),
      postMessage: (data) => posts.push(data),
      terminate: vi.fn(),
    }
    const call = inWorker(() => slowStart, { limit: 2000, slow: SLOW })
    const answer = call('x')
    await vi.advanceTimersByTimeAsync(60000)
    expect(slowStart.terminate).not.toHaveBeenCalled()
    listeners.message({ data: { ready: true } })
    await vi.advanceTimersByTimeAsync(1999)
    expect(slowStart.terminate).not.toHaveBeenCalled()
    listeners.message({ data: { value: 'done' } })
    await expect(answer).resolves.toBe('done')
    expect(posts).toEqual([['x']])
    await vi.advanceTimersByTimeAsync(5000)
    expect(slowStart.terminate).not.toHaveBeenCalled()
  })

  it('makes calls wait their turn, and runs only the newest of those that wait', async () => {
    const seen = []
    const { call } = setup((x) => {
      seen.push(x)
      return x === 'hang' ? never : x
    })
    const hung = call('hang').catch((error) => error.message)
    await settle()
    const second = call('second')
    const third = call('third')
    await expect(second).resolves.toBeUndefined()
    expect(seen).toEqual(['hang'])
    await vi.advanceTimersByTimeAsync(2000)
    await expect(hung).resolves.toBe(SLOW)
    await expect(third).resolves.toBe('third')
    expect(seen).toEqual(['hang', 'third'])
  })

  it('runs a waiting call on the same worker when the one before it finishes', async () => {
    const { Fake, call } = setup(async (x) => x)
    const first = call(1)
    const second = call(2)
    await expect(first).resolves.toBe(1)
    await expect(second).resolves.toBe(2)
    expect(Fake.made).toHaveLength(1)
  })

  it('fails when the worker itself breaks, and recovers with a new one', async () => {
    const { Fake, call } = setup((x) => x)
    const lost = call('x').catch((error) => error)
    Fake.made[0].outside.error.forEach((to) => to({ message: 'Script error.' }))
    const error = await lost
    expect(error).not.toBeInstanceOf(ToolError)
    expect(error.message).toBe('The background worker failed: Script error.')
    expect(Fake.made[0].stopped).toBe(true)
    await expect(call('y')).resolves.toBe('y')
    expect(Fake.made).toHaveLength(2)
  })
})
