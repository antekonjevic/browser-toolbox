import { serveWorker } from '#toolkit/worker-task.js'

/**
 * A stand-in for `Worker` where there are no workers (jsdom): a class whose
 * instances do the work of `run` on the same thread, through the same messages
 * a real worker would send. `made` lists the instances.
 */
export function fakeWorkerClass(run) {
  return class FakeWorker {
    static made = []
    outside = { message: [], error: [] }
    inside = []
    stopped = false

    constructor() {
      FakeWorker.made.push(this)
      serveWorker(run, {
        addEventListener: (type, listener) => this.inside.push(listener),
        postMessage: (data) => this.later(() => this.outside.message.forEach((to) => to({ data }))),
      })
    }

    // Messages arrive after the code that sent them has finished, and never after a stop.
    later(deliver) {
      queueMicrotask(() => this.stopped || deliver())
    }

    addEventListener(type, listener) {
      this.outside[type].push(listener)
    }

    postMessage(data) {
      this.later(() => this.inside.forEach((to) => to({ data })))
    }

    terminate() {
      this.stopped = true
    }
  }
}
