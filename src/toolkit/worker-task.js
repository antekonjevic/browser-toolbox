// Work that may never finish, done in a background worker: the page stays
// usable, and work that takes too long is stopped.
import { ToolError } from './tool-error.js'

/**
 * Inside the worker: answers every message, a list of arguments, with what
 * `run` makes of them. `scope` is the worker's global object.
 */
export function serveWorker(run, scope) {
  scope.addEventListener('message', async ({ data }) => {
    try {
      scope.postMessage({ value: await run(...data) })
    } catch (error) {
      scope.postMessage({ error: { name: error.name, message: error.message } })
    }
  })
  // The page counts the time from here, not from when it asked for the worker.
  scope.postMessage({ ready: true })
}

/**
 * On the page: a function that passes its arguments to a worker that runs
 * `serveWorker`, and gives a promise of the answer. `start()` makes the
 * worker, on the first call and again after one was stopped.
 *
 * A call that runs longer than `limit` milliseconds stops the worker and
 * fails with a ToolError that says `slow`. Calls made while one is running
 * wait their turn; of those, only the newest runs, and the others give
 * undefined. Arguments and answers must be plain data.
 */
export function inWorker(start, { limit, slow }) {
  let worker = null
  let ready = false
  let running = null
  let waiting = null

  const stop = () => {
    worker.terminate()
    worker = null
    ready = false
  }
  const finish = (settle) => {
    const call = running
    clearTimeout(call.timer)
    running = null
    settle(call)
    if (waiting) {
      const next = waiting
      waiting = null
      send(next)
    }
  }
  const watch = () => {
    running.timer = setTimeout(() => {
      stop()
      finish((call) => call.reject(new ToolError(slow)))
    }, limit)
  }
  const receive = ({ data }) => {
    if (data.ready) {
      ready = true
      watch()
    } else if (data.error) {
      const { name, message } = data.error
      finish((call) =>
        call.reject(name === 'ToolError' ? new ToolError(message) : new Error(message)),
      )
    } else finish((call) => call.resolve(data.value))
  }
  // The worker's own file failed: it could not be loaded, or it broke outside a call.
  const broken = (event) => {
    stop()
    finish((call) => call.reject(new Error(`The background worker failed: ${event.message}`)))
  }
  function send(call) {
    running = call
    if (!worker) {
      worker = start()
      worker.addEventListener('message', receive)
      worker.addEventListener('error', broken)
    }
    worker.postMessage(call.args)
    if (ready) watch()
  }

  return (...args) =>
    new Promise((resolve, reject) => {
      const call = { args, resolve, reject }
      if (!running) send(call)
      else {
        waiting?.resolve(undefined)
        waiting = call
      }
    })
}
