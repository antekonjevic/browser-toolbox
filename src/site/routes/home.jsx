import { Button, Stack, Text, Title } from '@mantine/core'
import { spotlight } from '@mantine/spotlight'
import { IconSearch } from '@tabler/icons-react'
import { SITE_DESCRIPTION, SITE_NAME } from '#site/config.js'
import { pageMeta, siteJsonLd } from '#site/seo.js'
import { tools } from '#site/all-tools.js'

export function meta() {
  return pageMeta({
    description: SITE_DESCRIPTION,
    path: '/',
    jsonLd: siteJsonLd(SITE_DESCRIPTION),
  })
}

export default function Home() {
  return (
    <Stack gap="md" align="flex-start" py="xl">
      <Title order={1}>{SITE_NAME}</Title>
      <Text size="lg" maw={640}>
        {SITE_DESCRIPTION}
      </Text>
      <Button
        size="md"
        leftSection={<IconSearch size={18} stroke={1.5} aria-hidden />}
        onClick={() => spotlight.open()}
      >
        Find a tool
      </Button>
      <Text size="sm" c="dimmed">
        {tools.length} tools, all free, all offline-ready.
      </Text>
    </Stack>
  )
}
