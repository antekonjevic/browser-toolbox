import { Alert, Box, Stack, Table, Text, Title } from '@mantine/core'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import { useFileResult } from '#toolkit/useFileResult.js'
import { analyzeFile, outputs } from './tool.js'

function ResultTable({ table }) {
  return (
    <Stack gap="xs">
      <Title order={3} size="h5" id={`har-${table.id}`}>
        {table.title}
      </Title>
      {/* Narrow screens scroll the table sideways; the region is reachable by keyboard. */}
      <Box
        tabIndex={0}
        role="region"
        aria-labelledby={`har-${table.id}`}
        style={{ overflowX: 'auto' }}
      >
        <Table striped verticalSpacing={4} data-output={`table-${table.id}`}>
          <Table.Thead>
            <Table.Tr>
              {table.columns.map((column) => (
                <Table.Th key={column} scope="col" style={{ whiteSpace: 'nowrap' }}>
                  {column}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {table.rows.map((row, i) => (
              <Table.Tr key={i}>
                {row.map((cell, at) => (
                  <Table.Td
                    key={at}
                    style={
                      at === row.length - 1 &&
                      table.columns.length === 4 &&
                      table.columns[3] === 'Request'
                        ? { overflowWrap: 'anywhere', minWidth: 240 }
                        : { whiteSpace: 'nowrap' }
                    }
                  >
                    {cell}
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Box>
    </Stack>
  )
}

export default function HarAnalyzer() {
  const { value: har, error, load } = useFileResult(analyzeFile)

  return (
    <ToolFrame>
      <FileDrop
        onFile={load}
        accept=".har,.json,application/json"
        buttonLabel="Choose a HAR file"
        hint="Drop a HAR file here, or choose one. It is read in your browser and goes nowhere."
      />
      <ToolMessage error={error} />
      {har && (
        <Stack gap="lg">
          <Text fw={600} style={{ overflowWrap: 'anywhere' }} data-output="name">
            {har.name}
          </Text>
          <Stats outputs={outputs} values={har} />
          {har.note && (
            <Alert color="yellow" variant="light" data-output="note">
              {har.note}
            </Alert>
          )}
          {har.tables.map((table) => (
            <ResultTable key={table.id} table={table} />
          ))}
        </Stack>
      )}
    </ToolFrame>
  )
}
