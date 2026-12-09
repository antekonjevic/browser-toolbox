import { Badge, Box, List, Stack, Table, Title } from '@mantine/core'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

const lines = (values) =>
  values.length === 0
    ? '—'
    : values.map((value) => (
        <div key={value} style={{ overflowWrap: 'anywhere' }}>
          {value}
        </div>
      ))

function Details({ result }) {
  if (!result) return null
  return (
    <Stack gap="lg">
      {result.notes.length > 0 && (
        <Stack gap="xs">
          <Title order={3} size="h5">
            Things to look at
          </Title>
          <List size="sm" spacing={4} data-output="notes">
            {result.notes.map((note) => (
              <List.Item key={note}>{note}</List.Item>
            ))}
          </List>
        </Stack>
      )}
      <Stack gap="xs">
        <Title order={3} size="h5" id="iam-statements">
          Statements
        </Title>
        {/* Narrow screens scroll the table sideways; the region is reachable by keyboard. */}
        <Box
          tabIndex={0}
          role="region"
          aria-labelledby="iam-statements"
          style={{ overflowX: 'auto' }}
        >
          <Table striped verticalSpacing={6} miw={640} data-output="rows">
            <Table.Thead>
              <Table.Tr>
                <Table.Th scope="col">Statement</Table.Th>
                <Table.Th scope="col">Effect</Table.Th>
                <Table.Th scope="col">Who</Table.Th>
                <Table.Th scope="col">Actions</Table.Th>
                <Table.Th scope="col">Resources</Table.Th>
                <Table.Th scope="col">Conditions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {result.rows.map((row) => (
                <Table.Tr key={row.number} style={{ verticalAlign: 'top' }}>
                  <Table.Th scope="row" style={{ overflowWrap: 'anywhere' }}>
                    {row.sid ?? row.number}
                  </Table.Th>
                  <Table.Td>
                    <Badge color={row.effect === 'Allow' ? 'teal' : 'red'} variant="dot">
                      {row.effect}
                    </Badge>
                  </Table.Td>
                  <Table.Td>{lines(row.who)}</Table.Td>
                  <Table.Td ff="monospace" fz="sm">
                    {lines(row.actions)}
                  </Table.Td>
                  <Table.Td ff="monospace" fz="sm">
                    {lines(row.resources)}
                  </Table.Td>
                  <Table.Td>{lines(row.conditions)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Box>
      </Stack>
    </Stack>
  )
}

export default function IamPolicyVisualizer() {
  return <StatsTool tool={tool}>{(result) => <Details result={result} />}</StatsTool>
}
