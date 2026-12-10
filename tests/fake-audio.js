/**
 * A stand-in for the browser's sound system where there is none (Node, jsdom).
 * `Context` is the class to use as AudioContext; `made` lists its instances.
 * Each instance lists the nodes it made in `nodes`, and every node remembers
 * what was done to it: `to` (what it is connected to), `started` and `stopped`
 * (the times), and for each setting a list of `calls`. With `clock`, a function
 * that gives seconds, the sound system's clock follows it (a test's fake timers).
 */
export function fakeAudio({ state = 'running', sampleRate = 48000, clock } = {}) {
  const made = []

  /** A setting that can be changed over time, such as a volume or a pitch. */
  const setting = (value) => {
    const self = { value, calls: [] }
    for (const name of [
      'setValueAtTime',
      'linearRampToValueAtTime',
      'exponentialRampToValueAtTime',
      'setTargetAtTime',
      'cancelScheduledValues',
    ]) {
      self[name] = (...args) => self.calls.push([name, ...args])
    }
    return self
  }

  class Context {
    state = state
    sampleRate = sampleRate
    time = 0
    destination = { kind: 'speakers' }
    nodes = []
    resumed = 0
    closed = false

    constructor() {
      made.push(this)
    }

    /** The clock of the sound system, in seconds: `clock()` when one was given, else what a test sets. */
    get currentTime() {
      return clock ? clock() : this.time
    }

    set currentTime(seconds) {
      this.time = seconds
    }

    node(kind, more) {
      const node = {
        kind,
        to: [],
        started: null,
        stopped: null,
        connect(target) {
          node.to.push(target)
        },
        disconnect() {
          node.to = []
        },
        start(at) {
          node.started = at
        },
        stop(at) {
          node.stopped = at
        },
        /** What the browser does when a sound has run out or was stopped. */
        end() {
          node.onended?.()
        },
        ...more,
      }
      this.nodes.push(node)
      return node
    }

    /** The nodes of one kind, in the order they were made. */
    all(kind) {
      return this.nodes.filter((node) => node.kind === kind)
    }

    createGain() {
      return this.node('gain', { gain: setting(1) })
    }

    createOscillator() {
      return this.node('tone', { type: 'sine', frequency: setting(440) })
    }

    createStereoPanner() {
      return this.node('side', { pan: setting(0) })
    }

    createBufferSource() {
      return this.node('source', { buffer: null, loop: false })
    }

    createBuffer(numberOfChannels, length, rate) {
      const channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
      return {
        numberOfChannels,
        length,
        sampleRate: rate,
        duration: length / rate,
        copyToChannel: (samples, channel) => channels[channel].set(samples),
        getChannelData: (channel) => channels[channel],
      }
    }

    resume() {
      this.resumed += 1
      this.state = 'running'
    }

    close() {
      this.closed = true
    }
  }

  return { Context, made }
}
