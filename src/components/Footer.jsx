import { Anchor, Divider, Group, Text } from '@mantine/core'
import { QR_APP_URL, REPO_URL } from '../config.js'

export function Footer() {
  return (
    <footer>
      <Divider mt={48} mb="md" />
      <Text size="sm" c="dimmed">
        Everything you type stays in your browser. Toolbox is hosted on GitHub Pages, which, like
        any web host, sees your IP address and the pages you load.
      </Text>
      <Group gap="lg" mt="sm" mb="xl">
        <Anchor href={REPO_URL} size="sm">
          Source on GitHub
        </Anchor>
        <Anchor href={`${REPO_URL}/blob/main/LICENSE`} size="sm">
          MIT licence
        </Anchor>
        <Anchor href={QR_APP_URL} size="sm">
          QR code generator
        </Anchor>
      </Group>
    </footer>
  )
}
