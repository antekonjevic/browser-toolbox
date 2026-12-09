import { SimpleGrid, Text } from '@mantine/core'
import { FormTool } from './FormTool.jsx'
import { formatResult } from './format.js'
import { Highlights } from './Highlights.jsx'
import { OutputBox } from './parts.jsx'

/**
 * Labelled results in a grid. `outputs` is [{ id, label, decimals?, suffix? }];
 * `values` holds a number or a text for each id, and is undefined until there
 * is a result.
 */
export function Stats({ outputs, values }) {
  return (
    <SimpleGrid component="dl" cols={{ base: 2, sm: 3 }} spacing="md" m={0}>
      {outputs.map((output) => (
        <div key={output.id}>
          <Text component="dt" size="sm" c="dimmed">
            {output.label}
          </Text>
          <Text
            component="dd"
            m={0}
            size="xl"
            fw={600}
            data-output={output.id}
            style={{ overflowWrap: 'anywhere' }}
          >
            {formatResult(output, values?.[output.id])}
          </Text>
        </div>
      ))}
    </SimpleGrid>
  )
}

/**
 * A form whose result is a handful of numbers: the tool exports `outputs` next
 * to `fields`, and `build` returns a value for each output id. A tool can show
 * more below the numbers: with `highlightsLabel`, the `parts` of its result as
 * a marked text; with `outputLabel`, the `text` of its result in the output
 * box; and anything else with `children(result, values)`.
 */
export function StatsTool({ tool, children }) {
  return (
    <FormTool tool={tool}>
      {(result, values) => (
        <>
          <Stats outputs={tool.outputs} values={result} />
          {tool.highlightsLabel && (
            <Highlights
              label={tool.highlightsLabel}
              parts={result?.parts}
              placeholder={tool.placeholder}
            />
          )}
          {tool.outputLabel && <OutputBox label={tool.outputLabel} value={result?.text ?? ''} />}
          {children?.(result, values)}
        </>
      )}
    </FormTool>
  )
}
