import { Button, Group, Stack, Switch, Text, VisuallyHidden } from '@mantine/core'
import { useState } from 'react'
import { FormTool } from '#toolkit/FormTool.jsx'
import { CopyResult } from '#toolkit/parts.jsx'
import * as tool from './tool.js'

function Draw({ result }) {
  // Which name is uncovered, in which draw: a new draw covers everything again.
  const [open, setOpen] = useState({ result: null, giver: null, all: false })
  const mine = open.result === result
  const all = mine && open.all
  const shown = (giver) => all || (mine && open.giver === giver)
  const uncovered = result.pairs.find(({ giver }) => !all && shown(giver))

  return (
    <Stack gap="sm">
      <Text size="sm">
        The names are drawn. Hand the device to each person in turn: they press their own name, read
        who they give to, and hide it again.
      </Text>
      <Stack gap={6} component="ul" m={0} p={0} aria-label="Draw" style={{ listStyle: 'none' }}>
        {result.pairs.map(({ giver, receiver }) => (
          <Group key={giver} component="li" gap="sm" wrap="nowrap" data-giver>
            <Button
              variant={shown(giver) && !all ? 'filled' : 'default'}
              size="compact-md"
              miw={72}
              disabled={all}
              aria-label={`${shown(giver) ? 'Hide' : 'Show'} who ${giver} gives to`}
              onClick={() => setOpen({ result, giver: shown(giver) ? null : giver, all: false })}
            >
              {shown(giver) && !all ? 'Hide' : 'Show'}
            </Button>
            <Text style={{ overflowWrap: 'anywhere' }}>
              <Text span inherit fw={600}>
                {giver}
              </Text>{' '}
              {shown(giver) ? (
                <>
                  gives to{' '}
                  <Text span inherit fw={600} data-receiver>
                    {receiver}
                  </Text>
                </>
              ) : (
                <Text span inherit c="dimmed">
                  gives to …
                </Text>
              )}
            </Text>
          </Group>
        ))}
      </Stack>
      <VisuallyHidden aria-live="polite" data-output="announcement">
        {uncovered ? `${uncovered.giver} gives to ${uncovered.receiver}` : ''}
      </VisuallyHidden>
      <Group gap="md">
        <Switch
          label="Show the whole list (for the organizer)"
          checked={all}
          onChange={(event) => setOpen({ result, giver: null, all: event.currentTarget.checked })}
        />
        {all && <CopyResult value={result.text} name="the list" />}
      </Group>
    </Stack>
  )
}

export default function SecretSantaGenerator() {
  return <FormTool tool={tool}>{(result) => result && <Draw result={result} />}</FormTool>
}
