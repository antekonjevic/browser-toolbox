import { Anchor, AppShell, Burger, Container, Group } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { Notifications } from '@mantine/notifications'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { SITE_NAME } from './config.js'
import { withTrailingSlash } from './registry.js'
import { groups, tools } from './all-tools.js'
import { Footer } from './Footer.jsx'
import { Search, SearchButton } from './Search.jsx'
import { ShowCategory, Sidebar } from './Sidebar.jsx'
import { ThemeSwitcher } from './ThemeSwitcher.jsx'
import { UpdateNotice } from './UpdateNotice.jsx'

/** Adds a missing trailing slash to the address, like GitHub Pages does. */
function useTrailingSlash() {
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    const fixed = withTrailingSlash(pathname)
    if (fixed) navigate(fixed + search + hash, { replace: true })
  }, [pathname, search, hash, navigate])
}

/** Header, sidebar, main area and footer around every page. */
export function Shell({ children }) {
  const [navOpen, { toggle: toggleNav, open: openNav, close: closeNav }] = useDisclosure(false)
  // On small screens the closed sidebar slides out of view; `inert` keeps its
  // links out of the keyboard and screen reader order while it is hidden.
  const isSmallScreen = useMediaQuery('(max-width: 47.99em)')
  useTrailingSlash()

  // A page can send its visitor to a category of the tool list. On a small
  // screen the list is opened for it.
  const [shown, setShown] = useState(null)
  const showCategory = useCallback(
    (id) => {
      setShown({ id })
      openNav()
    },
    [openNav],
  )

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 280, breakpoint: 'sm', collapsed: { mobile: !navOpen } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger
              opened={navOpen}
              onClick={toggleNav}
              hiddenFrom="sm"
              size="sm"
              aria-label={navOpen ? 'Close tool list' : 'Open tool list'}
              aria-expanded={navOpen}
              aria-controls="tool-list"
            />
            <Anchor component={Link} to="/" fw={700} size="lg" c="inherit" underline="never">
              {SITE_NAME}
            </Anchor>
          </Group>
          <Group gap="sm" wrap="nowrap">
            <SearchButton />
            <ThemeSwitcher />
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar id="tool-list" aria-label="Tools" inert={isSmallScreen && !navOpen}>
        <Sidebar groups={groups} onNavigate={closeNav} shown={shown} />
      </AppShell.Navbar>

      <AppShell.Main>
        <Container size={960} px={{ base: 0, sm: 'md' }}>
          <ShowCategory value={showCategory}>{children}</ShowCategory>
          <Footer />
        </Container>
      </AppShell.Main>

      <Search tools={tools} />
      <Notifications />
      <UpdateNotice />
    </AppShell>
  )
}
