import { Button, Textarea } from '@mantine/core'
import { IconRefresh } from '@tabler/icons-react'
import { useState } from 'react'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { initialFieldState, readFields } from './fields.js'
import { Fields, describeSettings } from './Fields.jsx'
import { ExampleBlock, OutputBox, Sample, ToolFrame, ToolMessage } from './parts.jsx'
import { Swatches } from './Swatches.jsx'
import { useToolResult } from './useToolResult.js'

/**
 * Text in, text out: the shared interface for `transform` tools. A tool that
 * uses randomness (a shuffle) exports `again`, the label of a button that runs
 * it once more; its `run` then gets a random source as third argument. A tool
 * whose output is colors exports `swatches(output)`, the colors to show under it.
 * `inputHint` is a line under the input's label that says what can be typed.
 * Every `run` gets the current time as fourth argument, for a tool that says
 * how long ago or how far off a date is; an example of such a tool has a `now`.
 */
export default function TransformTool({ tool }) {
  const fields = tool.options ?? []
  const inputLabel = tool.inputLabel ?? 'Input'
  const outputLabel = tool.outputLabel ?? 'Output'
  const [input, setInput] = useState('')
  const [state, setState] = useState(() => initialFieldState(fields))
  // The example fixes the randomness and the time, so that it gives the output it shows.
  const [draw, setDraw] = useState({ round: 0, seed: null, now: null })
  const { values, errors } = readFields(fields, state)
  const ready = Object.keys(errors).length === 0
  const waiting = !ready || (input === '' && !tool.runOnEmpty)

  const result = useToolResult(
    () => {
      if (waiting) return ''
      const now = draw.now === null ? new Date() : new Date(draw.now)
      if (!tool.again) return tool.run(input, values, undefined, now)
      const random = draw.seed === null ? cryptoRandom() : seededRandom(draw.seed)
      return tool.run(input, values, random, now)
    },
    JSON.stringify([input, state, draw]),
  )

  const fresh = () => setDraw({ round: draw.round + 1, seed: null, now: null })
  const change = (set) => (value) => {
    set(value)
    if (draw.seed !== null || draw.now !== null) fresh()
  }
  const example = tool.examples?.[0]
  const tryExample = () => {
    setInput(example.input)
    setState(initialFieldState(fields, example.options))
    setDraw({ round: draw.round + 1, seed: example.seed ?? null, now: example.now ?? null })
  }

  return (
    <ToolFrame>
      <Fields fields={fields} state={state} errors={errors} onChange={change(setState)} />
      <Textarea
        label={inputLabel}
        description={tool.inputHint}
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
      {tool.swatches && <Swatches colors={result.value ? tool.swatches(result.value) : []} />}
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
