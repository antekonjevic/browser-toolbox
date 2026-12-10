import { Button, Group, SimpleGrid, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { DTMF_COLUMNS, DTMF_PAD, DTMF_ROWS, dtmfPlan, dtmfSamples } from '#lib/audio/dtmf.js'
import { downloadBlob } from '#toolkit/download.js'
import { Field } from '#toolkit/Fields.jsx'
import { initialFieldState } from '#toolkit/fields.js'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { SliderField } from '#toolkit/SliderField.jsx'
import { NO_SOUND, createSound, playBuffer, toBuffer, volumeGain } from '#toolkit/sound.js'
import { ToolError } from '#toolkit/tool-error.js'
import {
  SEQUENCE_FIELD,
  START_VOLUME,
  TIME_FIELDS,
  TONE_FIELD,
  keyText,
  planText,
  readSequence,
  readTimes,
  sequenceWav,
} from './tool.js'

export default function DtmfGenerator() {
  const [sequence, setSequence] = useState('')
  const [lengths, setLengths] = useState(() => initialFieldState(TIME_FIELDS))
  const [volume, setVolume] = useState(START_VOLUME)
  // What the page last played, in words.
  const [said, setSaid] = useState('')
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(null)
  const [sound] = useState(createSound)
  const current = useRef(null)

  const { times, errors } = readTimes(lengths)

  useEffect(() => () => sound.close(), [sound])
  useEffect(() => sound.setVolume(volumeGain(volume)), [sound, volume])

  /** Plays a plan in place of whatever sounds now. Returns false where there is no sound. */
  const play = (plan, whole) => {
    // Sound is allowed only after a click; this is the click.
    const way = sound.open()
    if (!way) {
      setError(new ToolError(NO_SOUND))
      return false
    }
    current.current?.stop()
    const buffer = toBuffer(way.context, [dtmfSamples(plan, way.context.sampleRate)])
    const mine = playBuffer(way, buffer, {
      // A sound that was replaced ends too; only the newest one changes the page.
      onEnd: () => {
        if (current.current !== mine) return
        current.current = null
        setPlaying(false)
      },
    })
    current.current = mine
    setPlaying(whole)
    setError(null)
    return true
  }

  const pressKey = (key) => {
    setSequence(sequence + key)
    // A key sounds for the tone length, or for the usual one while that cannot be read.
    const tone = times?.tone ?? TONE_FIELD.default
    if (play(dtmfPlan([key], { tone, gap: 0 }), false)) setSaid(keyText(key))
  }
  /** The typed sequence as { keys, plan }, or null after saying what is wrong with it. */
  const read = () => {
    if (!times) return null
    try {
      return readSequence(sequence, times)
    } catch (problem) {
      setError(problem)
      return null
    }
  }
  const playSequence = () => {
    const ready = read()
    if (ready && play(ready.plan, true)) setSaid(planText(ready.plan))
  }
  const stop = () => current.current.stop()
  const save = () => {
    const ready = read()
    if (!ready) return
    const { bytes, name } = sequenceWav(ready)
    downloadBlob(new Blob([bytes], { type: 'audio/wav' }), name)
    setError(null)
  }

  return (
    <ToolFrame>
      <SimpleGrid cols={5} spacing="xs" maw={360} role="group" aria-label="Keypad">
        <span />
        {DTMF_COLUMNS.map((hertz) => (
          <Text key={hertz} size="xs" c="dimmed" ta="center" aria-hidden>
            {hertz} Hz
          </Text>
        ))}
        {DTMF_PAD.map((keys, row) => [
          <Text
            key={DTMF_ROWS[row]}
            size="xs"
            c="dimmed"
            ta="right"
            aria-hidden
            style={{ alignSelf: 'center' }}
          >
            {DTMF_ROWS[row]} Hz
          </Text>,
          ...keys.map((key) => (
            <Button
              key={key}
              variant="default"
              size="lg"
              px={0}
              aria-label={`Key ${key}`}
              onClick={() => pressKey(key)}
            >
              {key}
            </Button>
          )),
        ])}
      </SimpleGrid>
      <Text size="sm" c="dimmed" aria-live="polite" data-output="said" mih="1.55em">
        {said}
      </Text>
      <Field field={SEQUENCE_FIELD} value={sequence} onChange={setSequence} />
      <Group align="flex-start">
        {TIME_FIELDS.map((field) => (
          <Field
            key={field.id}
            field={field}
            value={lengths[field.id]}
            error={errors[field.id]}
            onChange={(value) => setLengths({ ...lengths, [field.id]: value })}
          />
        ))}
      </Group>
      <Group>
        <Button onClick={playing ? stop : playSequence} data-playing={playing || undefined}>
          {playing ? 'Stop' : 'Play the keys'}
        </Button>
        <Button variant="default" onClick={save}>
          Save as a WAV file
        </Button>
      </Group>
      <SliderField label="Volume" text={`${volume}%`} value={volume} onChange={setVolume} />
      <ToolMessage error={error} />
    </ToolFrame>
  )
}
