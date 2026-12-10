import { ActionIcon, Button, Kbd } from '@mantine/core'
import { useOs } from '@mantine/hooks'
import { Spotlight, spotlight } from '@mantine/spotlight'
import { IconSearch } from '@tabler/icons-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { rankTools, toolPath } from './registry.js'

/** The Ctrl+K / ⌘K search dialog. Nothing is rendered until it opens. */
export function Search({ tools }) {
  const navigate = useNavigate()
  const actions = useMemo(
    () =>
      new Map(
        tools.map((tool) => [
          tool,
          {
            id: tool.slug,
            label: tool.title,
            description: tool.description,
            onClick: () => navigate(toolPath(tool.slug)),
          },
        ]),
      ),
    [tools, navigate],
  )

  return (
    <Spotlight
      actions={[...actions.values()]}
      // The best fits first; the dialog shows the first eight.
      filter={(query) => rankTools(tools, query).map((tool) => actions.get(tool))}
      limit={8}
      shortcut={['mod + K']}
      nothingFound="No tools match"
      highlightQuery
      scrollable
      maxHeight={420}
      searchProps={{
        'aria-label': 'Search tools',
        placeholder: 'Search tools…',
        leftSection: <IconSearch size={18} stroke={1.5} aria-hidden />,
      }}
    />
  )
}

/** The header button that opens the search dialog. */
export function SearchButton() {
  // The shortcut hint depends on the device, so it is filled in after the
  // first render (useOs returns "undetermined" until then).
  const os = useOs()
  const hint = os === 'macos' || os === 'ios' ? '⌘ K' : 'Ctrl K'

  return (
    <>
      {/* Small screens: icon only, so the header fits. */}
      <ActionIcon
        variant="default"
        size="lg"
        hiddenFrom="sm"
        aria-label="Search"
        onClick={() => spotlight.open()}
      >
        <IconSearch size={18} stroke={1.5} aria-hidden />
      </ActionIcon>
      <Button
        variant="default"
        visibleFrom="sm"
        leftSection={<IconSearch size={16} stroke={1.5} aria-hidden />}
        rightSection={os === 'undetermined' ? null : <Kbd size="xs">{hint}</Kbd>}
        onClick={() => spotlight.open()}
        aria-keyshortcuts="Control+K Meta+K"
      >
        Search
      </Button>
    </>
  )
}
