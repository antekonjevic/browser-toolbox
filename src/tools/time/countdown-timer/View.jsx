import { Button, Group, Text, TextInput } from '@mantine/core'
import { useEffect, useState } from 'react'
import { timerText } from '#lib/time/timer.js'
import { createBeeper } from '#toolkit/beep.js'
import { Field } from '#toolkit/Fields.jsx'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { TimeFace } from '#toolkit/TimeFace.jsx'
import { useTabTitle } from '#toolkit/useTabTitle.js'
import { useTick } from '#toolkit/useTick.js'
import {
  DEFAULT_LENGTH,
  MODE_FIELD,
  SOUND_FIELD,
  pauseCount,
  readGoal,
  resumeCount,
  settle,
  startCount,
  statusText,
  timeLeft,
} from './tool.js'

const UNTIL_FIELD = { id: 'until', type: 'datetime', label: 'Date and time' }

export default function CountdownTimer() {
  const [mode, setMode] = useState(MODE_FIELD.default)
  const [length, setLength] = useState(DEFAULT_LENGTH)
  const [until, setUntil] = useState('')
  const [sound, setSound] = useState(SOUND_FIELD.default)
  const [count, setCount] = useState(null)
  const [now, setNow] = useState(0)
  const [error, setError] = useState(null)
  const [beeper] = useState(createBeeper)
  useEffect(() => () => beeper.close(), [beeper])

  useTick(count?.timer.running ?? false, 200, () => {
    const at = Date.now()
    const next = settle(count, at)
    if (next.done && sound) beeper.play()
    setCount(next)
    setNow(at)
  })

  const start = () => {
    const at = Date.now()
    try {
      const total = readGoal({ mode, length, until }, at)
      // Sound is allowed only after a click; this is the click.
      beeper.prime()
      setCount({ ...startCount(total, at), fixed: mode === 'until' })
      setNow(at)
      setError(null)
    } catch (problem) {
      setError(problem)
    }
  }
  const act = (change) => () => {
    const at = Date.now()
    setCount(change(count, at))
    setNow(at)
  }

  const left = count ? timerText(timeLeft(count, now), { up: true }) : '00:00'
  useTabTitle(count ? (count.done ? 'Time is up' : left) : '')

  return (
    <ToolFrame>
      {!count && (
        <>
          <Field field={MODE_FIELD} value={mode} onChange={setMode} />
          {mode === 'length' ? (
            <TextInput
              label="Length"
              description="Such as 5 minutes, 1h 30m, 90s or 1:30:00. A number alone is minutes."
              value={length}
              onChange={(event) => setLength(event.currentTarget.value)}
              autoComplete="off"
            />
          ) : (
            <Field field={UNTIL_FIELD} value={until} onChange={setUntil} />
          )}
        </>
      )}
      <TimeFace label="Time left">{left}</TimeFace>
      <Text ta="center" c="dimmed" aria-live="polite" data-output="status" mih="1.55em">
        {count && statusText(count, now)}
      </Text>
      <Group justify="center">
        {!count && <Button onClick={start}>Start</Button>}
        {count && !count.done && !count.fixed && (
          <Button onClick={act(count.timer.running ? pauseCount : resumeCount)}>
            {count.timer.running ? 'Pause' : 'Resume'}
          </Button>
        )}
        {count && (
          <Button variant="default" onClick={() => setCount(null)}>
            Reset
          </Button>
        )}
      </Group>
      <Group justify="center">
        <Field field={SOUND_FIELD} value={sound} onChange={setSound} />
      </Group>
      <ToolMessage error={error} />
    </ToolFrame>
  )
}
