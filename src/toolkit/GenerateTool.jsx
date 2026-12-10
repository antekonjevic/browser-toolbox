import { Button } from '@mantine/core'
import { IconRefresh } from '@tabler/icons-react'
import { useState } from 'react'
import { initialFieldState, readFields } from './fields.js'
import { cryptoRandom } from '#lib/crypto/random.js'
import { Fields } from './Fields.jsx'
import { OutputBox, ToolFrame, ToolMessage } from './parts.jsx'
import { useToolResult } from './useToolResult.js'

/**
 * Options in, fresh output on every change: the shared interface for
 * `generate` tools. A tool whose output depends only on its options (a number
 * sequence) exports `again = false`, and gets no "Generate again" button.
 * A tool with several results (a key pair) exports `outputLabels`: its output
 * is then those parts with an empty line between them, each shown in a box of
 * its own.
 */
export default function GenerateTool({ tool }) {
  const fields = tool.options ?? []
  const [state, setState] = useState(() => initialFieldState(fields))
  const [round, setRound] = useState(0)
  const { values, errors } = readFields(fields, state)
  const ready = Object.keys(errors).length === 0

  const result = useToolResult(
    () => {
      if (!ready) return ''
      return tool.generate(values, cryptoRandom(), new Date())
    },
    JSON.stringify([state, round]),
  )

  const labels = tool.outputLabels ?? [tool.outputLabel ?? 'Output']
  const parts = labels.length === 1 ? [result.value ?? ''] : (result.value ?? '').split('\n\n')
  const again = tool.again !== false && (
    <Button
      leftSection={<IconRefresh size={16} />}
      onClick={() => setRound((n) => n + 1)}
      disabled={!ready}
    >
      Generate again
    </Button>
  )

  return (
    <ToolFrame>
      <Fields fields={fields} state={state} errors={errors} onChange={setState} />
      {labels.map((label, index) => (
        <OutputBox
          key={label}
          label={label}
          value={parts[index] ?? ''}
          actions={index === 0 && again}
          // Several boxes under each other: a short part (one line of a public key) stays low.
          minRows={labels.length === 1 ? undefined : 2}
          copyName={labels.length === 1 ? undefined : label}
        />
      ))}
      <ToolMessage error={result.error} />
    </ToolFrame>
  )
}
