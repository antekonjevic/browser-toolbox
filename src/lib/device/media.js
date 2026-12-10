// The camera and the microphone: what to ask the browser for, and what to say
// when it gives none. Nothing here keeps or sends what they pick up.
import { ToolError } from '#toolkit/tool-error.js'

const DEVICES = {
  camera: { name: 'camera', kind: 'videoinput', label: 'Camera' },
  microphone: { name: 'microphone', kind: 'audioinput', label: 'Microphone' },
}

/**
 * What to ask the browser for. A camera is asked for the largest picture it
 * has; without that, most browsers hand out a small one. `deviceId` picks one
 * device out of several.
 */
export function constraintsFor(device, deviceId) {
  const which = deviceId ? { deviceId: { exact: deviceId } } : {}
  if (device === 'camera') {
    return { video: { ...which, width: { ideal: 4096 }, height: { ideal: 2160 } } }
  }
  return { audio: deviceId ? which : true }
}

// The names browsers give to a refusal, old ones included.
const REFUSED = ['NotAllowedError', 'SecurityError', 'PermissionDeniedError']
const MISSING = ['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError']
const BUSY = ['NotReadableError', 'TrackStartError', 'AbortError']

/**
 * Why there is no camera or microphone, as an error with words for the user.
 * `error` is what the browser's request failed with, or null where the
 * browser has no such request at all.
 */
export function mediaProblem(error, device) {
  const { name } = DEVICES[device]
  if (!error) {
    return new ToolError(
      `This browser gives this page no ${name}. Pages get one only over a secure (https) connection, and some in-app browsers give none at all.`,
    )
  }
  if (REFUSED.includes(error.name)) {
    return new ToolError(
      `The ${name} was not allowed. Allow it for this site (the icon next to the address, or the browser's site settings) and try again. If the browser never asked, the system's privacy settings may keep the ${name} from the browser.`,
    )
  }
  if (MISSING.includes(error.name)) {
    return new ToolError(
      `No ${name} was found. Plug one in, or check that it is switched on, and try again.`,
    )
  }
  if (BUSY.includes(error.name)) {
    return new ToolError(
      `The ${name} is there, but it could not be started. Another program may be using it: close that program and try again.`,
    )
  }
  return new ToolError(`The ${name} could not be started (${error.name || 'unknown error'}).`)
}

/** What to say when a running camera or microphone goes away. */
export const mediaGone = (device) =>
  new ToolError(
    `The ${DEVICES[device].name} stopped: it was unplugged, switched off, or taken by another program.`,
  )

/** Switches off everything a stream holds, so that the light goes out. */
export function stopStream(stream) {
  for (const track of stream?.getTracks() ?? []) track.stop()
}

/**
 * The cameras or microphones out of the browser's list of devices, as choices
 * for a select. A browser hides the names until it has been allowed once;
 * those get a number instead.
 */
export function deviceChoices(devices, device) {
  const { kind, label } = DEVICES[device]
  return devices
    .filter((each) => each.kind === kind && each.deviceId)
    .map((each, i) => ({ value: each.deviceId, label: each.label || `${label} ${i + 1}` }))
}
