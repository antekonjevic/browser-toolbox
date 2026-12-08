import { Button, Stack, Text, Title } from '@mantine/core'
import { isChunkLoadError } from '../lib/errors.js'

/** The message for an error that stopped a page, with a Reload button. */
export function ErrorScreen({ error }) {
  const outdated = isChunkLoadError(error)
  return (
    <Stack align="center" gap="sm" maw={480} mx="auto" ta="center" py="xl">
      <Title order={1}>{outdated ? 'This page could not load' : 'Something went wrong'}</Title>
      <Text>
        {outdated
          ? 'A newer version of Toolbox may have been published, or the connection dropped. Reloading usually fixes it.'
          : 'An unexpected error stopped this page. Reloading usually fixes it.'}
      </Text>
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </Stack>
  )
}
