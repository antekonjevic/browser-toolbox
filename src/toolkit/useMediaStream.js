import { useCallback, useEffect, useRef, useState } from 'react'
import {
  constraintsFor,
  deviceChoices,
  mediaGone,
  mediaProblem,
  stopStream,
} from '#lib/device/media.js'

const OFF = { stream: null, error: null, busy: false }

/**
 * The camera or the microphone for a tool that tests it. `device` is 'camera'
 * or 'microphone'. Nothing is asked for until `start` is called, which a click
 * does. Gives back:
 *   stream   what the device sends while it is on, else null
 *   error    why it is not on, as an error with words for the user, else null
 *   busy     true while the browser is asking the user
 *   devices  the devices to choose from, known once one of them has been on
 *   start(deviceId)  switches on, the named device or the browser's choice
 *   stop()           switches off
 * The device is switched off when the tool leaves the page.
 */
export function useMediaStream(device) {
  const [state, setState] = useState(OFF)
  const [devices, setDevices] = useState([])
  const live = useRef(null)
  // Counts the requests: an answer to an older one is thrown away.
  const turn = useRef(0)

  const release = useCallback(() => {
    turn.current += 1
    stopStream(live.current)
    live.current = null
  }, [])

  const stop = useCallback(() => {
    release()
    setState(OFF)
  }, [release])

  const start = useCallback(
    async (deviceId) => {
      release()
      const mine = turn.current
      const media = navigator.mediaDevices
      if (!media?.getUserMedia) {
        setState({ ...OFF, error: mediaProblem(null, device) })
        return
      }
      setState({ ...OFF, busy: true })
      let stream
      try {
        stream = await media.getUserMedia(constraintsFor(device, deviceId))
      } catch (error) {
        if (mine === turn.current) setState({ ...OFF, error: mediaProblem(error, device) })
        return
      }
      if (mine !== turn.current) {
        stopStream(stream)
        return
      }
      live.current = stream
      // Unplugged, or taken away by the system.
      stream.getTracks()[0].addEventListener('ended', () => {
        if (live.current !== stream) return
        release()
        setState({ ...OFF, error: mediaGone(device) })
      })
      setState({ ...OFF, stream })
      // The names of the devices are given out only now that one is allowed.
      const all = await Promise.resolve(media.enumerateDevices?.() ?? []).catch(() => [])
      if (mine === turn.current) setDevices(deviceChoices(all, device))
    },
    [device, release],
  )

  useEffect(() => release, [release])

  return { ...state, devices, start, stop }
}
