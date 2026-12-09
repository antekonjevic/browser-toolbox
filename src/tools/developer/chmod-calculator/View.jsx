import { Checkbox, Group, List, Stack, Table, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import { RIGHTS, SPECIAL, WHO, describeMode, readMode } from './tool.js'

const OUTPUTS = [
  { id: 'octal', label: 'Number' },
  { id: 'listing', label: 'As ls shows it' },
  { id: 'command', label: 'Command', wide: true },
  { id: 'symbolic', label: 'The same in letters', wide: true },
]

export default function ChmodCalculator() {
  // The grid keeps the last mode that could be read while the text is being typed.
  const [state, setState] = useState({ text: '644', mode: 0o644, error: null })
  const { text, mode, error } = state
  const described = describeMode(mode)

  const type = (next) => {
    try {
      setState({ text: next, mode: readMode(next), error: null })
    } catch (caught) {
      setState({ text: next, mode, error: caught })
    }
  }
  const toggle = (bit) => {
    const next = mode ^ bit
    setState({ text: describeMode(next).octal, mode: next, error: null })
  }

  return (
    <ToolFrame>
      <TextInput
        label="Mode"
        description="A number (755), what ls shows (rwxr-xr-x), or what chmod takes (u=rwx,go=rx)"
        value={text}
        onChange={(event) => type(event.currentTarget.value)}
        autoComplete="off"
        spellCheck={false}
        styles={{ input: { fontFamily: 'var(--mantine-font-family-monospace)' } }}
      />
      <ToolMessage error={error} />
      <Table withRowBorders={false} verticalSpacing={6} w="auto" aria-label="Permissions">
        <Table.Thead>
          <Table.Tr>
            <Table.Td />
            {RIGHTS.map(([id, name]) => (
              <Table.Th key={id} scope="col" ta="center">
                {name}
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {WHO.map(([who, name, , shift]) => (
            <Table.Tr key={who}>
              <Table.Th scope="row">{name}</Table.Th>
              {RIGHTS.map(([right, rightName, , bit]) => (
                <Table.Td key={right}>
                  <Group justify="center">
                    <Checkbox
                      aria-label={`${name}: ${rightName.toLowerCase()}`}
                      checked={(mode & (bit << shift)) !== 0}
                      onChange={() => toggle(bit << shift)}
                    />
                  </Group>
                </Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      <Group gap="lg">
        {SPECIAL.map(([id, name, bit]) => (
          <Checkbox
            key={id}
            label={name}
            checked={(mode & bit) !== 0}
            onChange={() => toggle(bit)}
          />
        ))}
      </Group>
      <Stats outputs={OUTPUTS} values={described} />
      <Stack gap={4} aria-live="polite">
        <Text size="sm" c="dimmed">
          What it allows
        </Text>
        <List size="sm" data-output="words">
          {described.words.map((line) => (
            <List.Item key={line}>{line}</List.Item>
          ))}
        </List>
      </Stack>
    </ToolFrame>
  )
}
