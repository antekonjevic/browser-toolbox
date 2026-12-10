import { Group, Paper, Stack, Text } from '@mantine/core'
import { FormTool } from '#toolkit/FormTool.jsx'
import * as tool from './tool.js'

function Roll({ result }) {
  if (!result) return null
  return (
    <Stack gap="sm" data-output="roll">
      <Group gap="xs" data-output="dice">
        {result.rolls.map((roll, i) => (
          <Paper
            key={i}
            withBorder
            w={44}
            h={44}
            radius="md"
            style={{ display: 'grid', placeItems: 'center' }}
          >
            <Text fw={600} ff="monospace">
              {roll}
            </Text>
          </Paper>
        ))}
      </Group>
      <div>
        <Text size="sm" c="dimmed">
          Total of {result.notation}
        </Text>
        <Text size="xl" fw={700} data-output="total">
          {result.total}
        </Text>
      </div>
    </Stack>
  )
}

export default function DiceRoller() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <div aria-live="polite">
          <Roll result={result} />
        </div>
      )}
    </FormTool>
  )
}
