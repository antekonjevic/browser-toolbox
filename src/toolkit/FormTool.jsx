import { Button, Group } from '@mantine/core'
import { IconRefresh } from '@tabler/icons-react'
import { useState } from 'react'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'
import { initialFieldState, readFields } from './fields.js'
import { describeSettings } from './Fields.jsx'
import { FormFields } from './FormFields.jsx'
import { ExampleBlock, OutputBox, Sample, ToolFrame, ToolMessage } from './parts.jsx'
import { useToolResult } from './useToolResult.js'

const isEmpty = (value) =>
  value === undefined || (typeof value === 'string' ? value.trim() === '' : value.length === 0)

/** The fields a form shows for these values, and what is still needed before it can run. */
export function formStatus(fields, state) {
  const { values, errors, empty } = readFields(fields, state)
  const shown = fields.filter((field) => !field.show || field.show(values))
  const waiting = shown.some(
    (field) =>
      field.id in errors ||
      (field.required && isEmpty(values[field.id])) ||
      // A number field may be left empty only when it says so.
      (empty.includes(field.id) && !field.optional),
  )
  // An optional number that is left empty reaches the tool as null.
  for (const id of empty) values[id] = null
  const shownErrors = Object.fromEntries(shown.map((field) => [field.id, errors[field.id]]))
  return { values, shown, errors: shownErrors, ready: !waiting }
}

/**
 * A form in, a result out: the interface most `custom` tools share. The tool
 * exports `fields`, `build(values, random, now)` and `examples`; with `again`
 * (a button label) it uses randomness and can be run again. `again` may be a
 * function of the values, for a form that uses randomness only with some of
 * its settings: it returns the label, or nothing for no button.
 *
 * The result is shown as text, or by `children(value, values)` when a tool has
 * its own way of showing it (`value` is undefined until there is a result).
 * `fieldTypes` maps field types of the tool's own to the components that draw
 * them. An example may say what it shows in a `note`, in place of the list of
 * its values.
 */
export function FormTool({ tool, children, fieldTypes }) {
  const { fields } = tool
  const outputLabel = tool.outputLabel ?? 'Output'
  const [state, setState] = useState(() => initialFieldState(fields))
  // An example fixes the randomness and the time, so that it shows what it says.
  const [draw, setDraw] = useState({ round: 0, seed: null, now: null })
  const { values, shown, errors, ready } = formStatus(fields, state)

  const result = useToolResult(
    () => {
      if (!ready) return undefined
      const random = draw.seed === null ? cryptoRandom() : seededRandom(draw.seed)
      return tool.build(values, random, draw.now === null ? new Date() : new Date(draw.now))
    },
    JSON.stringify([state, draw]),
  )
  const value = ready ? result.value : undefined

  const fresh = () => setDraw({ round: draw.round + 1, seed: null, now: null })
  const change = (next) => {
    setState(next)
    if (draw.seed !== null || draw.now !== null) fresh()
  }
  const example = tool.examples?.[0]
  const tryExample = () => {
    setState(initialFieldState(fields, example.values))
    setDraw({ round: draw.round + 1, seed: example.seed ?? null, now: example.now ?? null })
  }

  const againLabel = typeof tool.again === 'function' ? tool.again(values) : tool.again
  const again = againLabel && (
    <Button leftSection={<IconRefresh size={16} />} onClick={fresh} disabled={!ready}>
      {againLabel}
    </Button>
  )

  return (
    <ToolFrame>
      <FormFields
        fields={shown}
        state={state}
        errors={errors}
        onChange={change}
        types={fieldTypes}
      />
      {children ? (
        <>
          {children(value, values)}
          {again && <Group>{again}</Group>}
        </>
      ) : (
        <OutputBox label={outputLabel} value={value ?? ''} actions={again} />
      )}
      <ToolMessage error={ready ? result.error : null} />
      {example && (
        <ExampleBlock
          settings={example.note ?? describeSettings(fields, example.values)}
          onTry={tryExample}
        >
          {!children && typeof example.output === 'string' && (
            <Sample label={outputLabel}>{example.output}</Sample>
          )}
        </ExampleBlock>
      )}
    </ToolFrame>
  )
}
