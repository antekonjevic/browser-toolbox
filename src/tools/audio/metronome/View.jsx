import { Box, Button, Group } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import {
  TEMPO_LEAST,
  TEMPO_MOST,
  TEMPO_START,
  addTap,
  beatAt,
  clampTempo,
  clickSamples,
  dueBeats,
  tapTempo,
} from '#lib/audio/metronome.js'
import { Field } from '#toolkit/Fields.jsx'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { SliderField } from '#toolkit/SliderField.jsx'
import { NO_SOUND, createSound, playBuffer, toBuffer, volumeGain } from '#toolkit/sound.js'
import { Stats } from '#toolkit/StatsTool.jsx'
import { ToolError } from '#toolkit/tool-error.js'
import { useTick } from '#toolkit/useTick.js'
import {
  ACCENT_FIELD,
  AHEAD_HIDDEN,
  AHEAD_SHOWN,
  BEATS_FIELD,
  LEAD_IN,
  LOOK_EVERY,
  START_VOLUME,
  TEMPO_FIELD,
  describeTempo,
  outputs,
  readTempo,
} from './tool.js'

export default function Metronome() {
  const [text, setText] = useState(String(TEMPO_START))
  const [beats, setBeats] = useState(BEATS_FIELD.default)
  const [accent, setAccent] = useState(ACCENT_FIELD.default)
  const [volume, setVolume] = useState(START_VOLUME)
  const [running, setRunning] = useState(false)
  // Which beat of the bar sounds now, for the dots; null while it is silent.
  const [beat, setBeat] = useState(null)
  const [error, setError] = useState(null)
  const [sound] = useState(createSound)
  // What a run needs between two looks: the way out, the two clicks, the beat
  // that comes next and the beats that were handed over.
  const run = useRef(null)
  const taps = useRef([])
  // The last tempo that could be read: what plays while the field holds something else.
  const [last, setLast] = useState(TEMPO_START)

  const reading = readTempo(text)
  const tempo = reading.tempo ?? last
  if (reading.tempo !== undefined && reading.tempo !== last) setLast(reading.tempo)
  const inBar = Number(beats)

  useEffect(() => () => sound.close(), [sound])
  useEffect(() => sound.setVolume(volumeGain(volume)), [sound, volume])

  useTick(running, LOOK_EVERY, () => {
    const { way, clicks } = run.current
    const now = way.context.currentTime
    const ahead = document.hidden ? AHEAD_HIDDEN : AHEAD_SHOWN
    const { due, next } = dueBeats(run.current.next, now + ahead, tempo, inBar)
    const sent = due.map((each) => ({
      ...each,
      click: playBuffer(way, each.beat === 0 && accent ? clicks.high : clicks.plain, {
        at: each.time,
      }),
    }))
    run.current.next = next
    // Beats that sounded more than a second ago are of no more use.
    run.current.sent = [...run.current.sent.filter(({ time }) => time > now - 1), ...sent]
    setBeat(beatAt(run.current.sent, now)?.beat ?? null)
  })

  const start = () => {
    // Sound is allowed only after a click; this is the click.
    const way = sound.open()
    if (!way) {
      setError(new ToolError(NO_SOUND))
      return
    }
    const click = (high) => toBuffer(way.context, [clickSamples(way.context.sampleRate, high)])
    run.current = {
      way,
      clicks: run.current?.clicks ?? { plain: click(false), high: click(true) },
      next: { time: way.context.currentTime + LEAD_IN, beat: 0 },
      sent: [],
    }
    setRunning(true)
  }
  const stop = () => {
    // Clicks that were handed over but have not sounded yet are taken back.
    for (const { click } of run.current.sent) click.stop(0)
    run.current.sent = []
    setRunning(false)
    setBeat(null)
  }
  const tap = () => {
    taps.current = addTap(taps.current, Date.now())
    const tapped = tapTempo(taps.current)
    if (tapped !== null) setText(String(tapped))
  }

  return (
    <ToolFrame>
      <Group align="flex-end">
        <Field field={TEMPO_FIELD} value={text} error={reading.error} onChange={setText} />
        <Button variant="default" onClick={tap}>
          Tap the tempo
        </Button>
      </Group>
      <SliderField
        label={`Tempo on a slider, ${TEMPO_LEAST} to ${TEMPO_MOST} BPM`}
        hideLabel
        wide
        text={`${tempo} BPM`}
        value={clampTempo(tempo)}
        onChange={(value) => setText(String(value))}
        min={TEMPO_LEAST}
        max={TEMPO_MOST}
      />
      <Group align="flex-end">
        <Field field={BEATS_FIELD} value={beats} onChange={setBeats} />
        <Field field={ACCENT_FIELD} value={accent} onChange={setAccent} />
      </Group>
      <Group gap="xs" aria-hidden data-output="dots" data-beat={beat ?? undefined} mih={28}>
        {Array.from({ length: inBar }, (_, i) => (
          <Box
            key={i}
            w={i === 0 && accent ? 28 : 20}
            h={i === 0 && accent ? 28 : 20}
            bg={
              i === beat
                ? 'var(--mantine-primary-color-filled)'
                : 'var(--mantine-color-default-border)'
            }
            style={{ borderRadius: '50%' }}
          />
        ))}
      </Group>
      <Group>
        <Button onClick={running ? stop : start} data-playing={running || undefined}>
          {running ? 'Stop' : 'Start'}
        </Button>
      </Group>
      <SliderField label="Volume" text={`${volume}%`} value={volume} onChange={setVolume} />
      <Stats outputs={outputs} values={describeTempo(tempo, inBar)} />
      <ToolMessage error={error} />
    </ToolFrame>
  )
}
