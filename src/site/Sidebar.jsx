import { CloseButton, Text, TextInput, VisuallyHidden } from '@mantine/core'
import { IconChevronRight, IconFilter } from '@tabler/icons-react'
import { useState } from 'react'
import { useLocation } from 'react-router'
import { filterGroups, toolPath } from './registry.js'
import classes from './Sidebar.module.css'
import { ToolNavLink } from './ToolLink.jsx'

/** The id of the category whose tool is at this address, if any. */
function categoryAt(groups, pathname) {
  return groups.find((group) => group.tools.some((tool) => toolPath(tool.slug) === pathname))?.id
}

/** A category's name and tool count; a button that folds its list when `onToggle` is given. */
function CategoryHeading({ group, open, onToggle }) {
  // The spaces keep the words apart for screen readers; the layout ignores them.
  const content = (
    <>
      <span id={`category-${group.id}`} className={classes.label}>
        {group.label}
      </span>{' '}
      <span className={classes.count}>
        {group.tools.length}{' '}
        <VisuallyHidden>{group.tools.length === 1 ? 'tool' : 'tools'}</VisuallyHidden>
      </span>
    </>
  )

  return (
    <h2 className={classes.heading}>
      {onToggle ? (
        <button
          type="button"
          className={classes.row}
          aria-expanded={open}
          aria-controls={`category-${group.id}-tools`}
          onClick={onToggle}
        >
          {content}
          <IconChevronRight className={classes.chevron} size={14} stroke={2} aria-hidden />
        </button>
      ) : (
        <span className={classes.row}>{content}</span>
      )}
    </h2>
  )
}

/**
 * A filter box and every tool, grouped by category. All links are in the
 * prerendered HTML; filtering and folding a category only hide them in the
 * browser.
 */
export function Sidebar({ groups, onNavigate }) {
  const [query, setQuery] = useState('')
  const [closed, setClosed] = useState(() => new Set())
  const { pathname } = useLocation()
  const [lastPathname, setLastPathname] = useState(pathname)

  // Arriving at a tool (from search, a link or the back button) opens its
  // category, so the current page is always marked in view.
  if (pathname !== lastPathname) {
    setLastPathname(pathname)
    const current = categoryAt(groups, pathname)
    if (closed.has(current)) setClosed(new Set([...closed].filter((id) => id !== current)))
  }

  // Filtering shows every match, whatever is folded.
  const filtering = query.trim() !== ''
  const visible = filterGroups(groups, query)

  const toggle = (id) =>
    setClosed((before) => {
      const after = new Set(before)
      if (!after.delete(id)) after.add(id)
      return after
    })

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
        {visible.map((group) => {
          const open = filtering || !closed.has(group.id)
          return (
            <section key={group.id} aria-labelledby={`category-${group.id}`}>
              <CategoryHeading
                group={group}
                open={open}
                onToggle={filtering ? undefined : () => toggle(group.id)}
              />
              <ul id={`category-${group.id}-tools`} className={classes.list} hidden={!open}>
                {group.tools.map((tool) => (
                  <li key={tool.slug}>
                    <ToolNavLink slug={tool.slug} className={classes.link} onClick={onNavigate}>
                      {tool.title}
                    </ToolNavLink>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
        {visible.length === 0 && (
          <Text className={classes.empty} size="sm" c="dimmed" role="status">
            No tools match “{query}”.
          </Text>
        )}
      </div>
    </>
  )
}
