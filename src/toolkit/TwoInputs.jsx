import { Button, Group, SimpleGrid, Stack, Textarea } from '@mantine/core'
import { IconArrowsLeftRight } from '@tabler/icons-react'

/**
 * Two text inputs side by side (stacked on small screens), for tools that
 * compare or combine two texts, with a button that swaps them.
 * `values` is [first, second]; `onChange` receives the new pair.
 */
export function TwoInputs({ labels, values, onChange, minRows = 8, monospace = true }) {
  const style = monospace ? { input: { fontFamily: 'var(--mantine-font-family-monospace)' } } : {}
  return (
    <Stack gap="xs">
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        {labels.map((label, i) => (
          <Textarea
            key={label}
            label={label}
            value={values[i]}
            onChange={(event) => {
              const next = [...values]
              next[i] = event.currentTarget.value
              onChange(next)
            }}
            autosize
            minRows={minRows}
            maxRows={20}
            spellCheck={false}
            styles={style}
          />
        ))}
      </SimpleGrid>
      <Group>
        <Button
          variant="default"
          leftSection={<IconArrowsLeftRight size={16} />}
          onClick={() => onChange([values[1], values[0]])}
        >
          Swap
        </Button>
      </Group>
    </Stack>
  )
}
