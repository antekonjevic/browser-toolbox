import { Anchor, Button, Card, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { spotlight } from '@mantine/spotlight'
import { IconArrowRight, IconSearch } from '@tabler/icons-react'
import { use } from 'react'
import { SITE_DESCRIPTION, SITE_NAME } from '#site/config.js'
import { pageMeta, siteJsonLd } from '#site/seo.js'
import { ShowCategory } from '#site/Sidebar.jsx'
import { ToolLink } from '#site/ToolLink.jsx'
import { bySlug, groups, tools } from '#site/all-tools.js'
import classes from './home.module.css'

export function meta() {
  return pageMeta({
    description: SITE_DESCRIPTION,
    path: '/',
    jsonLd: siteJsonLd(SITE_DESCRIPTION),
  })
}

/** One category: its name, three of its tools, and a button that opens it in the tool list. */
function CategoryCard({ group }) {
  const showCategory = use(ShowCategory)
  const heading = `home-${group.id}`
  return (
    <Card component="section" withBorder padding="md" radius="md" aria-labelledby={heading}>
      <Title order={2} size="h5" id={heading}>
        {group.label}
      </Title>
      <ul className={classes.examples}>
        {group.examples.map((slug) => (
          <li key={slug}>
            <Anchor component={ToolLink} slug={slug} size="sm">
              {bySlug.get(slug).title}
            </Anchor>
          </li>
        ))}
      </ul>
      <Anchor
        component="button"
        type="button"
        size="sm"
        fw={600}
        className={classes.all}
        aria-label={`All ${group.tools.length} tools in ${group.label}`}
        onClick={() => showCategory(group.id)}
      >
        All {group.tools.length} tools
        <IconArrowRight size={14} stroke={1.5} aria-hidden />
      </Anchor>
    </Card>
  )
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
        {tools.length} tools in {groups.length} categories, all free. To use them without a
        connection, switch on offline use at the bottom of the page.
      </Text>
      <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="md" w="100%" mt="md">
        {groups.map((group) => (
          <CategoryCard key={group.id} group={group} />
        ))}
      </SimpleGrid>
    </Stack>
  )
}
