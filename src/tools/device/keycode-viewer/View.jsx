import { Paper, Stack, Table, Text } from '@mantine/core'
import { useState } from 'react'
import { OutputBox, ToolFrame } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import { describeKey, outputs } from './tool.js'

// How many of the last keys stay listed.
const KEPT = 8

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform)

export default function KeycodeViewer() {
  const [keys, setKeys] = useState([])
  const [focused, setFocused] = useState(false)
  const [last] = keys

  function onKeyDown(event) {
    // Tab moves on, so that nobody gets stuck here; shortcuts of the browser stay its own.
    const leaves = event.key === 'Tab' || event.ctrlKey || event.metaKey
    if (!leaves) event.preventDefault()
    const described = describeKey(event, isMac())
    setKeys((before) => [{ ...described, id: (before[0]?.id ?? 0) + 1 }, ...before].slice(0, KEPT))
  }

  return (
    <ToolFrame>
      <Paper
        withBorder
        p="xl"
        tabIndex={0}
        role="application"
        aria-label="Key capture area: press a key to see its values. Tab moves on."
        data-capture
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          borderStyle: 'dashed',
          borderWidth: 2,
          borderColor: focused ? 'var(--mantine-primary-color-filled)' : undefined,
          cursor: 'pointer',
        }}
      >
        <Stack align="center" gap={4}>
          <Text fw={600} size="xl" ff="monospace" data-output="pressed" aria-live="polite">
            {last ? (last.key ?? 'Unidentified') : '⌨'}
          </Text>
          <Text ta="center" c="dimmed" size="sm">
            {focused
              ? 'Press any key. Tab moves on to the rest of the page.'
              : 'Click here, then press any key.'}
          </Text>
        </Stack>
      </Paper>
      <Stats outputs={outputs} values={last} />
      <OutputBox label="Test for this key in code" value={last?.text ?? ''} minRows={7} />
      {keys.length > 1 && (
        <Table aria-label="Keys pressed before" data-output="history">
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">event.key</Table.Th>
              <Table.Th scope="col">event.code</Table.Th>
              <Table.Th scope="col">event.keyCode</Table.Th>
              <Table.Th scope="col">Modifiers</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {keys.slice(1).map((key) => (
              <Table.Tr key={key.id}>
                <Table.Td ff="monospace">{key.key ?? '—'}</Table.Td>
                <Table.Td ff="monospace">{key.code ?? '—'}</Table.Td>
                <Table.Td ff="monospace">{key.keyCode ?? '—'}</Table.Td>
                <Table.Td>{key.modifiers ?? '—'}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </ToolFrame>
  )
}
