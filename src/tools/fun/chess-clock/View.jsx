import { Button, Group, Paper, SimpleGrid, Stack, Text } from '@mantine/core'
import { useEffect, useState } from 'react'
import { createBeeper } from '#toolkit/beep.js'
import { Field } from '#toolkit/Fields.jsx'
import { initialFieldState, readFields } from '#toolkit/fields.js'
import { ToolFrame } from '#toolkit/parts.jsx'
import { TimeFace } from '#toolkit/TimeFace.jsx'
import { useTabTitle } from '#toolkit/useTabTitle.js'
import { useTick } from '#toolkit/useTick.js'
import {
  FIELDS,
  NAMES,
  checkFlag,
  clockText,
  endTurn,
  newClock,
  pauseClock,
  resumeClock,
  startClock,
  statusText,
  timeLeft,
} from './tool.js'

/** Keeps the screen from switching off while `on`, where the browser can. */
function useAwake(on) {
  useEffect(() => {
    if (!on) return undefined
    let lock = null
    let over = false
    navigator.wakeLock?.request('screen').then(
      (held) => {
        if (over) held.release()
        else lock = held
      },
      // Not allowed (a battery saver, a hidden tab): the clock runs all the same.
      () => {},
    )
    return () => {
      over = true
      lock?.release()
    }
  }, [on])
}

export default function ChessClock() {
  const [settings, setSettings] = useState(() => initialFieldState(FIELDS))
  const [game, setGame] = useState(null)
  const [now, setNow] = useState(0)
  const [beeper] = useState(createBeeper)
  useEffect(() => () => beeper.close(), [beeper])

  const { values, errors, empty } = readFields(FIELDS, settings)
  const ready = Object.keys(errors).length === 0 && empty.length === 0
  // Before the game, the clock shows the time that is set.
  const clock = game ?? (ready ? newClock(values) : null)
  const running = game?.running ?? false
  useAwake(running)

  useTick(running, 100, () => {
    const at = Date.now()
    const next = checkFlag(game, at)
    if (next.flagged !== null) beeper.play()
    setGame(next)
    setNow(at)
  })

  const act = (change) => () => {
    const at = Date.now()
    setGame(change(game, at))
    setNow(at)
  }
  const start = () => {
    const at = Date.now()
    // Sound is allowed only after a click; this is the click.
    beeper.prime()
    setGame(startClock(newClock(values), 0, at))
    setNow(at)
  }

  const face = (side) => (clock ? clockText(timeLeft(clock, side, now)) : '--:--')
  useTabTitle(running ? `${face(game.turn)} ${NAMES[game.turn]}` : '')

  return (
    <ToolFrame>
      {!game && (
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          {FIELDS.map((field) => (
            <Field
              key={field.id}
              field={field}
              value={settings[field.id]}
              error={errors[field.id]}
              onChange={(value) => setSettings({ ...settings, [field.id]: value })}
            />
          ))}
        </SimpleGrid>
      )}
      {NAMES.map((name, side) => {
        const active = game?.turn === side && game.flagged === null
        return (
          <Paper
            key={name}
            withBorder
            p="sm"
            data-player={side}
            data-active={active || undefined}
            style={
              active
                ? { borderColor: 'var(--mantine-primary-color-filled)', borderWidth: 2 }
                : undefined
            }
          >
            <Stack gap={4}>
              <Group justify="space-between">
                <Text fw={600}>{name}</Text>
                <Text size="sm" c="dimmed" data-output="moves">
                  {game ? `${game.moves[side]} ${game.moves[side] === 1 ? 'move' : 'moves'}` : ''}
                </Text>
              </Group>
              <TimeFace label={`Time of ${name}`}>{face(side)}</TimeFace>
              <Button
                size="xl"
                fullWidth
                disabled={!running || game.turn !== side}
                aria-label={`End turn: ${name}`}
                onClick={act(endTurn)}
              >
                End turn
              </Button>
            </Stack>
          </Paper>
        )
      })}
      <Text ta="center" c="dimmed" aria-live="polite" data-output="status" mih="1.55em">
        {clock ? statusText(clock) : 'Set the time for the game.'}
      </Text>
      <Group justify="center">
        {!game && (
          <Button onClick={start} disabled={!ready}>
            Start
          </Button>
        )}
        {game && game.flagged === null && (
          <Button onClick={act(running ? pauseClock : resumeClock)}>
            {running ? 'Pause' : 'Resume'}
          </Button>
        )}
        {game && (
          <Button variant="default" onClick={() => setGame(null)}>
            Reset
          </Button>
        )}
      </Group>
    </ToolFrame>
  )
}
