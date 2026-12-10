import { Button, Group } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { Field } from '#toolkit/Fields.jsx'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { SliderField } from '#toolkit/SliderField.jsx'
import { NO_SOUND, createSound, startTone, volumeGain } from '#toolkit/sound.js'
import { Stats } from '#toolkit/StatsTool.jsx'
import { ToolError } from '#toolkit/tool-error.js'
import {
  FREQUENCY_FIELD,
  PAN,
  SIDE_FIELD,
  SLIDER_STEPS,
  START_FREQUENCY,
  START_VOLUME,
  WAVE_FIELD,
  describeTone,
  frequencyText,
  outputs,
  readFrequency,
  sliderFrequency,
  sliderPosition,
} from './tool.js'

export default function ToneGenerator() {
  const [text, setText] = useState(String(START_FREQUENCY))
  const [wave, setWave] = useState(WAVE_FIELD.default)
  const [side, setSide] = useState(SIDE_FIELD.default)
  const [volume, setVolume] = useState(START_VOLUME)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(null)
  const [sound] = useState(createSound)
  const tone = useRef(null)
  // The last frequency that could be read: what plays while the field holds something else.
  const [last, setLast] = useState(START_FREQUENCY)

  const reading = readFrequency(text)
  const frequency = reading.frequency ?? last
  if (reading.frequency !== undefined && reading.frequency !== last) setLast(reading.frequency)

  useEffect(() => () => sound.close(), [sound])
  useEffect(() => sound.setVolume(volumeGain(volume)), [sound, volume])
  useEffect(() => {
    tone.current?.set({ frequency, wave, pan: PAN[side] })
  }, [frequency, wave, side])

  const play = () => {
    // Sound is allowed only after a click; this is the click.
    const way = sound.open()
    if (!way) {
      setError(new ToolError(NO_SOUND))
      return
    }
    tone.current = startTone(way, { frequency, wave, pan: PAN[side] })
    setPlaying(true)
  }
  const stop = () => {
    tone.current.stop()
    tone.current = null
    setPlaying(false)
  }

  return (
    <ToolFrame>
      <Field field={FREQUENCY_FIELD} value={text} error={reading.error} onChange={setText} />
      <SliderField
        label="Frequency on a slider, 20 to 20,000 Hz"
        hideLabel
        wide
        text={frequencyText(frequency)}
        value={sliderPosition(frequency)}
        onChange={(position) => setText(String(sliderFrequency(position)))}
        max={SLIDER_STEPS}
      />
      <Group align="flex-end">
        <Field field={WAVE_FIELD} value={wave} onChange={setWave} />
        <Field field={SIDE_FIELD} value={side} onChange={setSide} />
      </Group>
      <SliderField label="Volume" text={`${volume}%`} value={volume} onChange={setVolume} />
      <Group>
        <Button onClick={playing ? stop : play} data-playing={playing || undefined}>
          {playing ? 'Stop' : 'Play'}
        </Button>
      </Group>
      <Stats outputs={outputs} values={describeTone(frequency)} />
      <ToolMessage error={error} />
    </ToolFrame>
  )
}
