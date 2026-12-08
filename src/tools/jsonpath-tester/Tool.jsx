import { Code, SimpleGrid, Stack, Table, Text, TextInput, Textarea, Title } from '@mantine/core'
import { useDeferredValue, useMemo, useState } from 'react'
import {
  ExampleBlock,
  OutputBox,
  Sample,
  ToolFrame,
  ToolMessage,
} from '../../components/tool/parts.jsx'
import { ToolError } from '../../lib/tool-error.js'
import { SAMPLE, SYNTAX, queryJson } from './tool.js'

const MONO = { input: { fontFamily: 'var(--mantine-font-family-monospace)' } }

function run(query, json) {
  if (json.trim() === '') return {}
  try {
    return { matches: queryJson(query, json) }
  } catch (error) {
    if (error instanceof ToolError) return { error }
    throw error
  }
}

export default function JsonPathTester() {
  const [query, setQuery] = useState('$')
  const [json, setJson] = useState('')
  const deferredJson = useDeferredValue(json)
  const { matches, error } = useMemo(() => run(query, deferredJson), [query, deferredJson])

  return (
    <ToolFrame>
      <TextInput
        label="JSONPath query"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        autoComplete="off"
        spellCheck={false}
        styles={MONO}
      />
      <Textarea
        label="JSON"
        value={json}
        onChange={(event) => setJson(event.currentTarget.value)}
        autosize
        minRows={8}
        maxRows={20}
        spellCheck={false}
        styles={MONO}
      />
      <ToolMessage error={error} />
      {matches && (
        <Text fw={600} data-output="count">
          {matches.length === 0
            ? 'No matches.'
            : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}.`}
        </Text>
      )}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <OutputBox
          label="Values"
          value={
            matches
              ? JSON.stringify(
                  matches.map((match) => match.value),
                  null,
                  2,
                )
              : ''
          }
        />
        <OutputBox
          label="Paths"
          value={matches ? matches.map((match) => match.path).join('\n') : ''}
        />
      </SimpleGrid>
      <Stack gap="xs" component="section" aria-labelledby="jsonpath-syntax">
        <Title order={2} size="h4" id="jsonpath-syntax">
          Syntax
        </Title>
        <Table.ScrollContainer minWidth={420}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th scope="col">Query</Table.Th>
                <Table.Th scope="col">Selects</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {SYNTAX.map(([example, meaning]) => (
                <Table.Tr key={example}>
                  <Table.Td>
                    <Code>{example}</Code>
                  </Table.Td>
                  <Table.Td>{meaning}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Stack>
      <ExampleBlock
        onTry={() => {
          setQuery(SAMPLE.query)
          setJson(SAMPLE.json)
        }}
      >
        <Sample label="JSONPath query">{SAMPLE.query}</Sample>
        <Sample label="JSON">{SAMPLE.json}</Sample>
      </ExampleBlock>
    </ToolFrame>
  )
}
