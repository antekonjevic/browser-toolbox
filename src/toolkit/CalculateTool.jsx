import { SimpleGrid, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import { initialFieldState, readFields } from './fields.js'
import { formatOutput, formatResult } from './format.js'
import { Fields, describeSettings } from './Fields.jsx'
import { CopyResult, ExampleBlock, ToolFrame, ToolMessage } from './parts.jsx'
import { useToolResult } from './useToolResult.js'

/** What the copy button copies: the number alone, without separators or unit. */
function copyText(output, value) {
  return typeof value === 'number' ? formatOutput(output, value).replaceAll(',', '') : String(value)
}

/**
 * Number fields in, results out: the shared interface for `calculate` tools.
 * An input with `show(values)` is there only while it says so (the fields of
 * one system of units); what a hidden field holds does not hold up the result.
 * An output with `wide: true` is a sentence: it gets a row of its own.
 */
export default function CalculateTool({ tool }) {
  const [state, setState] = useState(() => initialFieldState(tool.inputs))
  const { values, errors, empty } = readFields(tool.inputs, state)
  const shown = tool.inputs.filter((input) => !input.show || input.show(values))
  const ready = shown.every((input) => !(input.id in errors) && !empty.includes(input.id))

  const result = useToolResult(() => (ready ? tool.calculate(values) : null), JSON.stringify(state))
  const results = result.value ?? {}

  const example = tool.examples?.[0]
  const tryExample = () => setState(initialFieldState(tool.inputs, example.values))

  return (
    <ToolFrame>
      <Fields fields={shown} state={state} errors={errors} onChange={setState} />
      <SimpleGrid component="dl" cols={{ base: 1, xs: 2, md: 3 }} spacing="md" m={0}>
        {tool.outputs.map((output) => {
          const value = results[output.id]
          return (
            <div key={output.id} style={output.wide ? { gridColumn: '1 / -1' } : undefined}>
              <Text component="dt" size="sm" c="dimmed">
                {output.label}
              </Text>
              <Stack component="dd" m={0} gap={4} align="flex-start">
                {/* A number of thirty digits breaks where the screen ends. */}
                <Text
                  size={output.wide ? 'md' : 'xl'}
                  fw={600}
                  data-output={output.id}
                  style={{ overflowWrap: 'anywhere' }}
                >
                  {formatResult(output, value)}
                </Text>
                {value !== undefined && value !== null && (
                  <CopyResult value={copyText(output, value)} name={output.label} />
                )}
              </Stack>
            </div>
          )
        })}
      </SimpleGrid>
      <ToolMessage error={result.error} />
      {example && (
        <ExampleBlock settings={describeSettings(tool.inputs, example.values)} onTry={tryExample}>
          <Text size="sm">
            {tool.outputs
              .map(
                (output) => `${output.label}: ${formatResult(output, example.results[output.id])}`,
              )
              .join(', ')}
          </Text>
        </ExampleBlock>
      )}
    </ToolFrame>
  )
}
