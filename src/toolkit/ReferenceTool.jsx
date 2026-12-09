import { Box, Table, Text, TextInput } from '@mantine/core'
import { Fragment, useState } from 'react'
import { ToolFrame } from './parts.jsx'
import { countLabel, filterEntries } from './reference.js'

const mono = { fontFamily: 'var(--mantine-font-family-monospace)' }

/**
 * A table to look things up in: the interface of the reference pages. The
 * tool exports `entries` (objects), `columns` ([{ id, label, mono? }]), `noun`
 * (what the entries are, in the plural) and optionally `filterHint`. Entries
 * with a `group` are shown under a heading for each group, in the order given.
 */
export function ReferenceTool({ tool, meta }) {
  const { entries, columns, noun } = tool
  const [query, setQuery] = useState('')
  const rows = filterEntries(tool, query)

  return (
    <ToolFrame>
      <TextInput
        label="Filter"
        description={tool.filterHint}
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        autoComplete="off"
        spellCheck={false}
      />
      <Text size="sm" c="dimmed" aria-live="polite" data-output="count">
        {countLabel(rows.length, entries.length, noun)}
      </Text>
      {/* Narrow screens scroll the table sideways; the region is reachable by keyboard. */}
      <Box
        tabIndex={0}
        role="region"
        aria-label={meta?.title ?? 'Reference table'}
        style={{ overflowX: 'auto' }}
      >
        <Table striped highlightOnHover verticalSpacing={6}>
          <Table.Thead>
            <Table.Tr>
              {columns.map((column) => (
                <Table.Th key={column.id} scope="col">
                  {column.label}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((entry, i) => (
              <Fragment key={entries.indexOf(entry)}>
                {entry.group && entry.group !== rows[i - 1]?.group && (
                  <Table.Tr data-group>
                    <Table.Th colSpan={columns.length} scope="colgroup" pt="md">
                      {entry.group}
                    </Table.Th>
                  </Table.Tr>
                )}
                <Table.Tr data-entry>
                  {columns.map((column) => (
                    <Table.Td
                      key={column.id}
                      style={column.mono ? { ...mono, overflowWrap: 'anywhere' } : undefined}
                    >
                      {entry[column.id]}
                    </Table.Td>
                  ))}
                </Table.Tr>
              </Fragment>
            ))}
          </Table.Tbody>
        </Table>
      </Box>
    </ToolFrame>
  )
}
