/**
 * A stand-in for the browser's cameras and microphones where there are none
 * (jsdom). `fakeMedia()` puts `navigator.mediaDevices` in place and gives back:
 *   asked     what each request asked for
 *   streams   the streams handed out; `streams[n].track` is its one track,
 *             with `stopped` (true once switched off) and `end()` (what the
 *             browser does when the device is unplugged)
 *   answer    with `hold: true`, requests wait until `answer()` is called
 *   remove()  takes `navigator.mediaDevices` away again
 * `cameras` and `microphones` list the devices as { deviceId, label, settings };
 * `refuse` is the name of the error every request fails with.
 */
export function fakeMedia({
  cameras = [
    {
      deviceId: 'cam-1',
      label: 'Front camera',
      settings: { width: 1280, height: 720, frameRate: 30, facingMode: 'user' },
    },
  ],
  microphones = [
    {
      deviceId: 'mic-1',
      label: 'Built-in microphone',
      settings: {
        sampleRate: 48000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
      },
    },
  ],
  refuse,
  hold = false,
  names = true,
} = {}) {
  const asked = []
  const streams = []
  const waiting = []

  function streamOf(kind, device) {
    const listeners = []
    const track = {
      kind,
      label: device.label,
      stopped: false,
      getSettings: () => ({ deviceId: device.deviceId, ...device.settings }),
      stop() {
        track.stopped = true
      },
      addEventListener(type, listener) {
        if (type === 'ended') listeners.push(listener)
      },
      end() {
        for (const listener of listeners) listener()
      },
    }
    const stream = { track, getTracks: () => [track] }
    streams.push(stream)
    return stream
  }

  const mediaDevices = {
    async getUserMedia(constraints) {
      asked.push(constraints)
      if (hold) await new Promise((resolve) => waiting.push(resolve))
      if (refuse) throw Object.assign(new Error('refused'), { name: refuse })
      const kind = constraints.video ? 'video' : 'audio'
      const list = kind === 'video' ? cameras : microphones
      const wanted = (constraints.video ?? constraints.audio).deviceId?.exact
      return streamOf(kind, list.find((each) => each.deviceId === wanted) ?? list[0])
    },
    async enumerateDevices() {
      const listed = (list, kind) =>
        list.map(({ deviceId, label }) => ({ kind, deviceId, label: names ? label : '' }))
      return [...listed(cameras, 'videoinput'), ...listed(microphones, 'audioinput')]
    },
  }
  Object.defineProperty(navigator, 'mediaDevices', { value: mediaDevices, configurable: true })

  return {
    asked,
    streams,
    mediaDevices,
    answer: () => waiting.shift()?.(),
    remove: () => delete navigator.mediaDevices,
  }
}

/**
 * A stand-in for the part of the sound system that listens to a microphone.
 * `Context` is the class to use as AudioContext and `made` lists its
 * instances; `sound.samples` is what the microphone picks up, read by the
 * page's analyser each time it looks.
 */
export function fakeListening(Base) {
  const sound = { samples: [] }
  class Context extends Base {
    createMediaStreamSource(stream) {
      return this.node('microphone', { stream })
    }

    createAnalyser() {
      return this.node('analyser', {
        fftSize: 2048,
        getFloatTimeDomainData(target) {
          target.fill(0)
          target.set(sound.samples)
        },
      })
    }
  }
  return { Context, sound }
}

/**
 * A stand-in for MediaRecorder. `made` lists the recorders; each hands over
 * one piece of sound when it is stopped, as the browser does.
 */
export function fakeRecorder() {
  const made = []
  class Recorder {
    state = 'inactive'
    mimeType = 'audio/webm'

    constructor(stream) {
      this.stream = stream
      made.push(this)
    }

    start() {
      this.state = 'recording'
    }

    stop() {
      this.state = 'inactive'
      this.ondataavailable({ data: new Blob(['sound']) })
      this.onstop()
    }
  }
  return { Recorder, made }
}
