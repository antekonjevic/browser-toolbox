import { Button, Textarea } from '@mantine/core'
import { IconRefresh } from '@tabler/icons-react'
import { useState } from 'react'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { initialFieldState, readFields } from './fields.js'
import { Fields, describeSettings } from './Fields.jsx'
import { ExampleBlock, OutputBox, Sample, ToolFrame, ToolMessage } from './parts.jsx'
import { useToolResult } from './useToolResult.js'

/**
 * Text in, text out: the shared interface for `transform` tools. A tool that
 * uses randomness (a shuffle) exports `again`, the label of a button that runs
 * it once more; its `run` then gets a random source as third argument.
 */
export default function TransformTool({ tool }) {
  const fields = tool.options ?? []
  const inputLabel = tool.inputLabel ?? 'Input'
  const outputLabel = tool.outputLabel ?? 'Output'
  const [input, setInput] = useState('')
  const [state, setState] = useState(() => initialFieldState(fields))
  // The example fixes the randomness, so that it gives the output it shows.
  const [draw, setDraw] = useState({ round: 0, seed: null })
  const { values, errors } = readFields(fields, state)
  const ready = Object.keys(errors).length === 0
  const waiting = !ready || (input === '' && !tool.runOnEmpty)

  const result = useToolResult(
    () => {
      if (waiting) return ''
      if (!tool.again) return tool.run(input, values)
      return tool.run(input, values, draw.seed === null ? cryptoRandom() : seededRandom(draw.seed))
    },
    JSON.stringify([input, state, draw]),
  )

  const fresh = () => setDraw({ round: draw.round + 1, seed: null })
  const change = (set) => (value) => {
    set(value)
    if (draw.seed !== null) fresh()
  }
  const example = tool.examples?.[0]
  const tryExample = () => {
    setInput(example.input)
    setState(initialFieldState(fields, example.options))
    setDraw({ round: draw.round + 1, seed: example.seed ?? null })
  }

  return (
    <ToolFrame>
      <Fields fields={fields} state={state} errors={errors} onChange={change(setState)} />
      <Textarea
        label={inputLabel}
        value={input}
        onChange={(event) => change(setInput)(event.currentTarget.value)}
        autosize
        minRows={4}
        maxRows={16}
        spellCheck={false}
        autoComplete="off"
      />
      <OutputBox
        label={outputLabel}
        value={result.value ?? ''}
        actions={
          tool.again && (
            <Button leftSection={<IconRefresh size={16} />} onClick={fresh} disabled={waiting}>
              {tool.again}
            </Button>
          )
        }
      />
      <ToolMessage error={result.error} />
      {example && (
        <ExampleBlock settings={describeSettings(fields, example.options)} onTry={tryExample}>
          <Sample label={inputLabel}>{example.input}</Sample>
          <Sample label={outputLabel}>{example.output}</Sample>
        </ExampleBlock>
      )}
    </ToolFrame>
  )
}
