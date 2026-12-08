import { Textarea } from '@mantine/core'
import { useState } from 'react'
import { initialFieldState, readFields } from '../../lib/fields.js'
import { Fields, describeSettings } from './Fields.jsx'
import { ExampleBlock, OutputBox, Sample, ToolFrame, ToolMessage } from './parts.jsx'
import { useToolResult } from './useToolResult.js'

/** Text in, text out: the shared interface for `transform` tools. */
export default function TransformTool({ tool }) {
  const fields = tool.options ?? []
  const inputLabel = tool.inputLabel ?? 'Input'
  const outputLabel = tool.outputLabel ?? 'Output'
  const [input, setInput] = useState('')
  const [state, setState] = useState(() => initialFieldState(fields))
  const { values, errors } = readFields(fields, state)
  const ready = Object.keys(errors).length === 0

  const result = useToolResult(
    () => {
      if (!ready || (input === '' && !tool.runOnEmpty)) return ''
      return tool.run(input, values)
    },
    JSON.stringify([input, state]),
  )

  const example = tool.examples?.[0]
  const tryExample = () => {
    setInput(example.input)
    setState(initialFieldState(fields, example.options))
  }

  return (
    <ToolFrame>
      <Fields fields={fields} state={state} errors={errors} onChange={setState} />
      <Textarea
        label={inputLabel}
        value={input}
        onChange={(event) => setInput(event.currentTarget.value)}
        autosize
        minRows={4}
        maxRows={16}
        spellCheck={false}
        autoComplete="off"
      />
      <OutputBox label={outputLabel} value={result.value ?? ''} />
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
