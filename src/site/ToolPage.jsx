import { Anchor, Button, Group, Stack, Text, Title } from '@mantine/core'
import { bySlug } from './all-tools.js'
import { ToolLink } from './ToolLink.jsx'
import { ToolArea } from '#toolkit/ToolArea.jsx'

/** The frame of every tool page: heading, description, the tool, and links. */
export function ToolPage({ tool }) {
  const inverse = tool.inverse ? bySlug.get(tool.inverse) : null
  // Related tools that are still planned are left out until they exist, and
  // the inverse too: it has its own link above.
  const related = tool.related
    .filter((slug) => slug !== tool.inverse)
    .map((slug) => bySlug.get(slug))
    .filter(Boolean)

  return (
    <Stack component="article" gap="md">
      <div>
        <Title order={1}>{tool.title}</Title>
        <Text mt={4} c="dimmed">
          {tool.description}
        </Text>
      </div>

      <ToolArea meta={tool} />

      {inverse && (
        <Text size="sm">
          <Anchor component={ToolLink} slug={inverse.slug}>
            Switch to {inverse.title}
          </Anchor>
        </Text>
      )}
      {tool.notice && (
        <Text size="sm" c="dimmed">
          {tool.notice}
        </Text>
      )}
      {related.length > 0 && (
        <nav aria-labelledby="related-tools">
          <Title order={2} size="h4" id="related-tools" mb="xs">
            Related tools
          </Title>
          <Group gap="xs">
            {related.map((other) => (
              <Button key={other.slug} component={ToolLink} slug={other.slug} variant="default">
                {other.title}
              </Button>
            ))}
          </Group>
        </nav>
      )}
    </Stack>
  )
}
