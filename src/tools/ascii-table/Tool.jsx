import { Box, Table, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { ToolFrame } from '../../components/tool/parts.jsx'
import { ASCII_ROWS, filterRows } from './tool.js'

const mono = { fontFamily: 'var(--mantine-font-family-monospace)' }

export default function AsciiTable() {
  const [query, setQuery] = useState('')
  const rows = filterRows(ASCII_ROWS, query)

  return (
    <ToolFrame>
      <TextInput
        label="Filter"
        description="A character, a code (65, 0x41, \x41, 01000001), an escape such as \n, or a name"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        autoComplete="off"
        spellCheck={false}
      />
      <Text size="sm" c="dimmed" aria-live="polite" data-output="count">
        {rows.length === ASCII_ROWS.length
          ? 'All 128 characters'
          : `${rows.length} of 128 characters`}
      </Text>
      {/* Narrow screens scroll the table sideways; the region is reachable by keyboard. */}
      <Box tabIndex={0} role="region" aria-label="ASCII table" style={{ overflowX: 'auto' }}>
        <Table striped highlightOnHover miw={520} verticalSpacing={4}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">Dec</Table.Th>
              <Table.Th scope="col">Hex</Table.Th>
              <Table.Th scope="col">Oct</Table.Th>
              <Table.Th scope="col">Binary</Table.Th>
              <Table.Th scope="col">Char</Table.Th>
              <Table.Th scope="col">Name</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr key={row.code}>
                <Table.Td style={mono}>{row.code}</Table.Td>
                <Table.Td style={mono}>{row.hex}</Table.Td>
                <Table.Td style={mono}>{row.octal}</Table.Td>
                <Table.Td style={mono}>{row.binary}</Table.Td>
                <Table.Td
                  style={mono}
                  c={row.control ? 'dimmed' : undefined}
                  fw={row.control ? undefined : 600}
                >
                  {row.code === 32 ? 'SP' : row.char}
                </Table.Td>
                <Table.Td>
                  {row.name}
                  {row.escape && (
                    <Text span inherit c="dimmed" style={mono}>
                      {' '}
                      {row.escape}
                    </Text>
                  )}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Box>
    </ToolFrame>
  )
}
