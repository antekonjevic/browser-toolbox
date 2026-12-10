import { Stack, Text } from '@mantine/core'
import { FormTool } from '#toolkit/FormTool.jsx'
import * as tool from './tool.js'

const NAMES = { heads: 'Heads', tails: 'Tails' }
const count = (number, side) => `${number} ${side}`

function Flips({ result }) {
  if (!result) return null
  const [first] = result.flips
  if (result.flips.length === 1) {
    return (
      <Text size="2rem" fw={700} data-output="result">
        {NAMES[first]}
      </Text>
    )
  }
  return (
    <Stack gap={4}>
      <Text size="xl" fw={700} data-output="result">
        {count(result.heads, 'heads')}, {count(result.tails, 'tails')}
      </Text>
      <Text ff="monospace" size="sm" style={{ overflowWrap: 'anywhere' }} data-output="sequence">
        {result.flips.map((flip) => NAMES[flip][0]).join(' ')}
      </Text>
    </Stack>
  )
}

export default function CoinFlip() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <div aria-live="polite">
          <Flips result={result} />
        </div>
      )}
    </FormTool>
  )
}
