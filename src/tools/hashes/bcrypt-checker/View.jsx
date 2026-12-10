import { Group, Paper, Text } from '@mantine/core'
import { IconCircleCheck, IconCircleX } from '@tabler/icons-react'
import { FormTool } from '#toolkit/FormTool.jsx'
import * as tool from './tool.js'

function Verdict({ result }) {
  if (!result) {
    return (
      <Text size="sm" c="dimmed">
        Enter a password and a bcrypt hash to see whether they belong together.
      </Text>
    )
  }
  const Icon = result.match ? IconCircleCheck : IconCircleX
  return (
    <Paper withBorder p="md" data-output="verdict">
      <Group gap="sm" wrap="nowrap">
        <Icon
          size={32}
          aria-hidden
          color={
            result.match ? 'var(--mantine-primary-color-filled)' : 'var(--mantine-color-error)'
          }
        />
        <div>
          <Text fw={600} size="lg">
            {result.match ? 'Match' : 'No match'}
          </Text>
          <Text size="sm">
            {result.match
              ? 'This password gives this hash.'
              : 'This hash was made from a different password.'}{' '}
            The hash is version {result.version} with cost {result.cost}.
          </Text>
        </div>
      </Group>
    </Paper>
  )
}

export default function BcryptChecker() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <div aria-live="polite">
          <Verdict result={result} />
        </div>
      )}
    </FormTool>
  )
}
