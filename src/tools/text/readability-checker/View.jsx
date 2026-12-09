import { Text } from '@mantine/core'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

export default function ReadabilityChecker() {
  return (
    <StatsTool tool={tool}>
      {(result) => (
        <Text fw={500} data-output="level" aria-live="polite">
          {result?.level}
        </Text>
      )}
    </StatsTool>
  )
}
