import { Box, Table, Text, Textarea } from '@mantine/core'
import { useState } from 'react'
import { Field } from '#toolkit/Fields.jsx'
import { ToolFrame } from '#toolkit/parts.jsx'
import { useNow } from '#toolkit/useTick.js'
import { CLOCK_FIELD, DEFAULT_PLACES, clocks } from './tool.js'

const COLUMNS = ['Place', 'Time', 'Date', 'From UTC', 'Compared with you']
const digits = { fontFamily: 'var(--mantine-font-family-monospace)', whiteSpace: 'nowrap' }

export default function WorldClock() {
  const [places, setPlaces] = useState(DEFAULT_PLACES)
  const [clock, setClock] = useState(CLOCK_FIELD.default)
  // Four looks a second, so that no second is skipped when a tick comes late.
  const now = useNow(true, 250)
  const { rows, unknown } =
    now === null ? { rows: [], unknown: [] } : clocks(places, now, clock === '12')

  return (
    <ToolFrame>
      <Textarea
        label="Places (one on each line)"
        description="A city, a time zone such as Europe/Zagreb, or an offset such as UTC+2. Your own time is always shown."
        value={places}
        onChange={(event) => setPlaces(event.currentTarget.value)}
        autosize
        minRows={3}
        maxRows={12}
        spellCheck={false}
        autoComplete="off"
      />
      <Field field={CLOCK_FIELD} value={clock} onChange={setClock} />
      <div aria-live="polite">
        {unknown.length > 0 && (
          <Text c="var(--mantine-color-error)" size="sm" data-tool-error>
            Not found: {unknown.join(', ')}. Try a large city nearby, a zone such as Europe/Zagreb
            or an offset such as UTC+2.
          </Text>
        )}
      </div>
      <Box
        tabIndex={0}
        role="region"
        aria-label="Clocks"
        style={{ overflowX: 'auto' }}
        data-output="clocks"
      >
        <Table verticalSpacing={6}>
          <Table.Thead>
            <Table.Tr>
              {COLUMNS.map((column) => (
                <Table.Th key={column} scope="col">
                  {column}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row, index) => (
              <Table.Tr key={index} data-clock>
                <Table.Th scope="row" fw={row.own ? 700 : 500}>
                  {row.place}
                </Table.Th>
                <Table.Td fz="lg" fw={600} style={digits}>
                  {row.time}
                </Table.Td>
                <Table.Td style={{ whiteSpace: 'nowrap' }}>{row.date}</Table.Td>
                <Table.Td style={{ whiteSpace: 'nowrap' }}>{row.offset}</Table.Td>
                <Table.Td>{row.gap}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Box>
    </ToolFrame>
  )
}
