import { CloseButton, Text, TextInput } from '@mantine/core'
import { IconFilter } from '@tabler/icons-react'
import { useState } from 'react'
import { filterGroups } from '../lib/registry.js'
import classes from './Sidebar.module.css'
import { ToolNavLink } from './ToolLink.jsx'

/**
 * A filter box and every tool, grouped by category. All links are in the
 * prerendered HTML; filtering only hides them in the browser.
 */
export function Sidebar({ groups, onNavigate }) {
  const [query, setQuery] = useState('')
  const visible = filterGroups(groups, query)

  return (
    <>
      <div className={classes.filter}>
        <TextInput
          aria-label="Filter tools"
          placeholder="Filter tools"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          leftSection={<IconFilter size={16} stroke={1.5} aria-hidden />}
          rightSection={
            query ? (
              <CloseButton size="sm" aria-label="Clear filter" onClick={() => setQuery('')} />
            ) : null
          }
        />
      </div>
      <div className={classes.scroll}>
        {visible.map((group) => (
          <section key={group.id} aria-labelledby={`category-${group.id}`}>
            <h2 id={`category-${group.id}`} className={classes.heading}>
              {group.label}
            </h2>
            <ul className={classes.list}>
              {group.tools.map((tool) => (
                <li key={tool.slug}>
                  <ToolNavLink slug={tool.slug} className={classes.link} onClick={onNavigate}>
                    {tool.title}
                  </ToolNavLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {visible.length === 0 && (
          <Text className={classes.empty} size="sm" c="dimmed" role="status">
            No tools match “{query}”.
          </Text>
        )}
      </div>
    </>
  )
}
