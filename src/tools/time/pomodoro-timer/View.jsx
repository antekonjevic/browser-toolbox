import { Button, Group, Text } from '@mantine/core'
import { useEffect, useState } from 'react'
import { timerText } from '#lib/time/timer.js'
import { createBeeper } from '#toolkit/beep.js'
import { defaultValues, initialFieldState, readFields } from '#toolkit/fields.js'
import { Fields } from '#toolkit/Fields.jsx'
import { ToolFrame } from '#toolkit/parts.jsx'
import { TimeFace } from '#toolkit/TimeFace.jsx'
import { useTabTitle } from '#toolkit/useTabTitle.js'
import { useTick } from '#toolkit/useTick.js'
import {
  FIRST,
  SETTINGS,
  pauseSession,
  phaseText,
  settle,
  skip,
  startSession,
  timeLeft,
} from './tool.js'

export default function PomodoroTimer() {
  const [form, setForm] = useState(() => initialFieldState(SETTINGS))
  // The last settings that could be read: a half-typed number changes nothing.
  const [settings, setSettings] = useState(() => defaultValues(SETTINGS))
  const [session, setSession] = useState(FIRST)
  const [now, setNow] = useState(0)
  const [beeper] = useState(createBeeper)
  useEffect(() => () => beeper.close(), [beeper])

  const { errors, empty } = readFields(SETTINGS, form)
  const change = (next) => {
    setForm(next)
    const read = readFields(SETTINGS, next)
    if (Object.keys(read.errors).length === 0 && read.empty.length === 0) setSettings(read.values)
  }

  const { running } = session.timer
  useTick(running, 250, () => {
    const at = Date.now()
    const next = settle(session, settings, at)
    if (next !== session && settings.sound) beeper.play(next.phase === 'focus' ? 2 : 3)
    setSession(next)
    setNow(at)
  })
  const act = (step) => () => {
    const at = Date.now()
    // Sound is allowed only after a click; this is one.
    beeper.prime()
    setSession(step(session, at))
    setNow(at)
  }

  const left = timerText(timeLeft(session, settings, now), { up: true })
  const phase = phaseText(session)
  const begun = session !== FIRST
  useTabTitle(running ? `${left} ${phase}` : '')

  return (
    <ToolFrame>
      <Text ta="center" fw={600} fz="lg" aria-live="polite" data-output="phase">
        {phase}
      </Text>
      <TimeFace label="Time left">{left}</TimeFace>
      <Group justify="center">
        <Button onClick={act(running ? pauseSession : startSession)}>
          {running ? 'Pause' : session.timer.banked > 0 ? 'Resume' : 'Start'}
        </Button>
        <Button variant="default" onClick={act((current, at) => skip(current, settings, at))}>
          Skip
        </Button>
        <Button variant="default" onClick={() => setSession(FIRST)} disabled={!begun}>
          Reset
        </Button>
      </Group>
      <Text ta="center" size="sm" c="dimmed" data-output="finished">
        Focus rounds finished: {session.finished}
      </Text>
      <Fields
        fields={SETTINGS}
        state={form}
        errors={{ ...errors, ...Object.fromEntries(empty.map((id) => [id, 'Enter a number.'])) }}
        onChange={change}
      />
    </ToolFrame>
  )
}
