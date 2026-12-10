import { Button, Group, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import {
  NOISE_LOOP,
  NOISE_VOLUME,
  SLEEP_FADE,
  SLEEP_FIELD,
  noiseSamples,
  sleepEnd,
} from '#lib/audio/noise.js'
import { cryptoRandom } from '#lib/crypto/random.js'
import { timerText } from '#lib/time/timer.js'
import { Field } from './Fields.jsx'
import { ToolFrame, ToolMessage } from './parts.jsx'
import { SliderField } from './SliderField.jsx'
import { NO_SOUND, createSound, playBuffer, toBuffer, volumeGain } from './sound.js'
import { ToolError } from './tool-error.js'
import { useTick } from './useTick.js'

/**
 * The page of a noise generator: the tool exports `color` (white, pink or
 * brown). The noise is worked out on the device when it is first played, a
 * different one for each speaker, and repeats without a seam.
 */
export function NoiseTool({ tool }) {
  const [volume, setVolume] = useState(NOISE_VOLUME)
  const [sleep, setSleep] = useState(SLEEP_FIELD.default)
  // While the noise plays: the moment from which the time to its end counts.
  const [since, setSince] = useState(null)
  const [now, setNow] = useState(0)
  const [error, setError] = useState(null)
  const [sound] = useState(createSound)
  const buffer = useRef(null)
  const noise = useRef(null)

  useEffect(() => () => sound.close(), [sound])
  useEffect(() => sound.setVolume(volumeGain(volume)), [sound, volume])

  const play = () => {
    // Sound is allowed only after a click; this is the click.
    const way = sound.open()
    if (!way) {
      setError(new ToolError(NO_SOUND))
      return
    }
    const random = cryptoRandom()
    const side = () => noiseSamples(tool.color, NOISE_LOOP, way.context.sampleRate, random)
    buffer.current ??= toBuffer(way.context, [side(), side()])
    noise.current = playBuffer(way, buffer.current, { loop: true, fadeIn: 0.3 })
    const at = Date.now()
    setSince(at)
    setNow(at)
  }
  const stop = (fade) => {
    // Two ticks can come before the page has caught up with the first: the second finds nothing.
    noise.current?.stop(fade)
    noise.current = null
    setSince(null)
  }
  const chooseSleep = (minutes) => {
    setSleep(minutes)
    // The time counts from the choice, not from when the noise began.
    if (since !== null) {
      const at = Date.now()
      setSince(at)
      setNow(at)
    }
  }

  const end = since === null ? null : sleepEnd(since, sleep)
  useTick(end !== null, 500, () => {
    const at = Date.now()
    if (at >= end) stop(SLEEP_FADE)
    else setNow(at)
  })

  return (
    <ToolFrame>
      <Group>
        <Button
          onClick={since === null ? play : () => stop(0.3)}
          data-playing={since !== null || undefined}
        >
          {since === null ? 'Play' : 'Stop'}
        </Button>
      </Group>
      <SliderField label="Volume" text={`${volume}%`} value={volume} onChange={setVolume} />
      <Group align="flex-end">
        <Field field={SLEEP_FIELD} value={sleep} onChange={chooseSleep} />
        <Text c="dimmed" size="sm" pb={8} data-output="left">
          {end !== null && `Stops in ${timerText(Math.max(0, end - now), { up: true })}`}
        </Text>
      </Group>
      <ToolMessage error={error} />
    </ToolFrame>
  )
}
