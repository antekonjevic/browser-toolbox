import { Box, Button, Group, Table, Text } from '@mantine/core'
import { useState } from 'react'
import { elapsedMs, timerText } from '#lib/time/timer.js'
import { CopyResult, ToolFrame } from '#toolkit/parts.jsx'
import { TimeFace } from '#toolkit/TimeFace.jsx'
import { useTabTitle } from '#toolkit/useTabTitle.js'
import { useNow } from '#toolkit/useTick.js'
import { RESET, addLap, lapRows, lapsText, pauseWatch, startWatch } from './tool.js'

const digits = { fontFamily: 'var(--mantine-font-family-monospace)', whiteSpace: 'nowrap' }

export default function Stopwatch() {
  const [watch, setWatch] = useState(RESET)
  // What a click saw; the ticks take over from there.
  const [seen, setSeen] = useState(0)
  const { running } = watch.timer
  const ticked = useNow(running, 50)
  const now = Math.max(seen, ticked ?? 0)

  const act = (change) => () => {
    const at = Date.now()
    setWatch(change(watch, at))
    setSeen(at)
  }
  const elapsed = elapsedMs(watch.timer, now)
  const started = running || elapsed > 0
  useTabTitle(running ? timerText(elapsed) : '')
  const rows = lapRows(watch.laps)

  return (
    <ToolFrame>
      <TimeFace label="Time">{timerText(elapsed, { hundredths: true })}</TimeFace>
      <Group justify="center">
        <Button onClick={act(running ? pauseWatch : startWatch)}>
          {running ? 'Pause' : started ? 'Resume' : 'Start'}
        </Button>
        <Button variant="default" onClick={act(addLap)} disabled={!running}>
          Lap
        </Button>
        <Button variant="default" onClick={() => setWatch(RESET)} disabled={!started}>
          Reset
        </Button>
      </Group>
      <Text size="sm" c="dimmed" aria-live="polite" data-output="laps">
        {rows.length === 0
          ? 'No laps yet.'
          : `${rows.length} lap${rows.length === 1 ? '' : 's'}, the newest first.`}
      </Text>
      {rows.length > 0 && (
        <>
          <Box tabIndex={0} role="region" aria-label="Laps" style={{ overflowX: 'auto' }}>
            <Table verticalSpacing={6} w="auto">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">Lap</Table.Th>
                  <Table.Th scope="col">Lap time</Table.Th>
                  <Table.Th scope="col">Total</Table.Th>
                  <Table.Th scope="col">
                    <Text span inherit visuallyHidden>
                      Note
                    </Text>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {rows.toReversed().map((row) => (
                  <Table.Tr key={row.number} data-lap>
                    <Table.Th scope="row">{row.number}</Table.Th>
                    <Table.Td style={digits}>{row.lap}</Table.Td>
                    <Table.Td style={digits}>{row.total}</Table.Td>
                    <Table.Td c="dimmed">{row.note}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Box>
          <Group>
            <CopyResult value={lapsText(watch.laps)} name="laps" />
          </Group>
        </>
      )}
    </ToolFrame>
  )
}
