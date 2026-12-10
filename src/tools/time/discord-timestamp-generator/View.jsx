import { Table, Text } from '@mantine/core'
import { FormTool } from '#toolkit/FormTool.jsx'
import { CopyResult } from '#toolkit/parts.jsx'
import * as tool from './tool.js'

function Codes({ result }) {
  if (!result) return null
  return (
    <Table.ScrollContainer minWidth={520}>
      <Table verticalSpacing="xs" data-output="codes">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Style</Table.Th>
            <Table.Th>Discord shows</Table.Th>
            <Table.Th>Code</Table.Th>
            <Table.Th>
              <Text span inherit style={{ position: 'absolute', clip: 'rect(0 0 0 0)' }}>
                Copy
              </Text>
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {result.styles.map(({ style, name, code, preview }) => (
            <Table.Tr key={style} data-style={style}>
              <Table.Td>{name}</Table.Td>
              <Table.Td>{preview}</Table.Td>
              <Table.Td>
                <Text span ff="monospace" size="sm">
                  {code}
                </Text>
              </Table.Td>
              <Table.Td>
                <CopyResult value={code} name={`the ${name.toLowerCase()} code`} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}

export default function DiscordTimestampGenerator() {
  return <FormTool tool={tool}>{(result) => <Codes result={result} />}</FormTool>
}
