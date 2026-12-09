import { Table, Text } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import { CHECKED, LIMITS } from '#lib/text/social-limits.js'
import { FormTool } from '#toolkit/FormTool.jsx'
import { formatNumber } from '#toolkit/format.js'
import * as tool from './tool.js'

function Left({ left }) {
  if (left >= 0) return formatNumber(left)
  return (
    <Text span fw={700} size="sm">
      <IconAlertTriangle size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} />{' '}
      {formatNumber(-left)} over
    </Text>
  )
}

function Limits({ result }) {
  return (
    <>
      <Table.ScrollContainer minWidth={420}>
        <Table aria-label="Character limits" verticalSpacing={6}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Network</Table.Th>
              <Table.Th>Where</Table.Th>
              <Table.Th ta="right">Limit</Table.Th>
              <Table.Th ta="right">Used</Table.Th>
              <Table.Th ta="right">Left</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {LIMITS.map(({ id, network, place, limit }) => (
              <Table.Tr key={id} data-output={id}>
                <Table.Td>{network}</Table.Td>
                <Table.Td>{place}</Table.Td>
                <Table.Td ta="right">{formatNumber(limit)}</Table.Td>
                <Table.Td ta="right" data-cell="used">
                  {result ? formatNumber(result[id].used) : '—'}
                </Table.Td>
                <Table.Td ta="right" data-cell="left">
                  {result ? <Left left={result[id].left} /> : '—'}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <Text size="sm" c="dimmed">
        An emoji counts as one character, except on X, where emoji and Chinese, Japanese and Korean
        characters count as two. X and Mastodon count every link as 23 characters. Limits as checked
        in {CHECKED}.
      </Text>
    </>
  )
}

export default function SocialCharacterCounter() {
  return <FormTool tool={tool}>{(result) => <Limits result={result} />}</FormTool>
}
