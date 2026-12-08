import { SimpleGrid, Switch } from '@mantine/core'
import { useMemo, useState } from 'react'
import { TwoInputs } from '../../components/tool/TwoInputs.jsx'
import {
  ExampleBlock,
  OutputBox,
  Sample,
  ToolFrame,
  ToolMessage,
} from '../../components/tool/parts.jsx'
import { ToolError } from '../../lib/tool-error.js'
import { SAMPLE, diffEnv, envReport } from './tool.js'

function run([first, second], showValues) {
  if (first.trim() === '' || second.trim() === '') return {}
  try {
    return { text: envReport(diffEnv(first, second), { showValues }) }
  } catch (error) {
    if (error instanceof ToolError) return { error }
    throw error
  }
}

export default function EnvDiff() {
  const [values, setValues] = useState(['', ''])
  const [showValues, setShowValues] = useState(false)
  const { text, error } = useMemo(() => run(values, showValues), [values, showValues])

  return (
    <ToolFrame>
      <TwoInputs
        labels={['First .env file', 'Second .env file']}
        values={values}
        onChange={setValues}
      />
      <Switch
        label="Show values that differ (they may be secrets)"
        checked={showValues}
        onChange={(event) => setShowValues(event.currentTarget.checked)}
      />
      <ToolMessage error={error} />
      <OutputBox label="Comparison" value={text ?? ''} />
      <ExampleBlock onTry={() => setValues(SAMPLE)}>
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <Sample label="First .env file">{SAMPLE[0]}</Sample>
          <Sample label="Second .env file">{SAMPLE[1]}</Sample>
        </SimpleGrid>
      </ExampleBlock>
    </ToolFrame>
  )
}
