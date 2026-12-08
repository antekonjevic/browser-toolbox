import { Anchor, Button, List, Stack, Text, Title } from '@mantine/core'
import { useMounted } from '@mantine/hooks'
import { spotlight } from '@mantine/spotlight'
import { IconSearch } from '@tabler/icons-react'
import { useLocation } from 'react-router'
import { suggestTools } from '../lib/registry.js'
import { tools } from '../registry.js'
import { ToolLink } from './ToolLink.jsx'

export function NotFound() {
  const { pathname } = useLocation()
  // The prerendered 404.html is served for every unknown address, so
  // suggestions are only worked out in the browser, after the first render.
  const mounted = useMounted()
  const suggestions = mounted ? suggestTools(pathname, tools) : []

  return (
    <Stack gap="md" align="flex-start">
      <Title order={1}>Page not found</Title>
      <Text>There is no tool at this address.</Text>
      {suggestions.length > 0 && (
        <div>
          <Text fw={600}>Did you mean:</Text>
          <List mt={4}>
            {suggestions.map((tool) => (
              <List.Item key={tool.slug}>
                <Anchor component={ToolLink} slug={tool.slug}>
                  {tool.title}
                </Anchor>
              </List.Item>
            ))}
          </List>
        </div>
      )}
      <Button
        leftSection={<IconSearch size={16} stroke={1.5} aria-hidden />}
        onClick={() => spotlight.open()}
      >
        Search all tools
      </Button>
    </Stack>
  )
}
