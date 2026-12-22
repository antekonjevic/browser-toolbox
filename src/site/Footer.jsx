import { Anchor, Box, Divider, Group, Text } from '@mantine/core'
import { QR_APP_URL, REPO_URL } from './config.js'
import { OfflineSwitch } from './OfflineSwitch.jsx'

export function Footer() {
  return (
    <footer>
      <Divider mt={48} mb="md" />
      <Text size="sm" c="dimmed">
        Everything you type stays in your browser. Toolbox is hosted on our own server, which, like
        any web host, sees your IP address and the pages you load.
      </Text>
      <Box mt="md">
        <OfflineSwitch />
      </Box>
      <Group gap="lg" mt="md" mb="xl">
        <Anchor href={REPO_URL} size="sm">
          Source on GitHub
        </Anchor>
        <Anchor href={`${REPO_URL}/blob/main/LICENSE`} size="sm">
          MIT license
        </Anchor>
        {/* A file the build writes: the notices of the packages and data in the site. */}
        <Anchor href="/licenses.txt" size="sm">
          Third-party licenses
        </Anchor>
        <Anchor href={QR_APP_URL} size="sm">
          QR code generator
        </Anchor>
      </Group>
    </footer>
  )
}
