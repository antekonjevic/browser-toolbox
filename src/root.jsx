import '@mantine/core/styles.css'
import '@mantine/spotlight/styles.css'
import '@mantine/notifications/styles.css'

import { Center, ColorSchemeScript, Loader, MantineProvider, mantineHtmlProps } from '@mantine/core'
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router'
import { ErrorScreen } from './components/ErrorScreen.jsx'
import { Shell } from './components/Shell.jsx'
import { SITE_NAME } from './config.js'
import { cssVariablesResolver, theme } from './theme.js'

export const links = () => [{ rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }]

// Used by the SPA fallback page; every route sets its own title.
export const meta = () => [{ title: SITE_NAME }]

export function Layout({ children }) {
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <ColorSchemeScript defaultColorScheme="auto" />
        <Meta />
        <Links />
      </head>
      <body>
        <MantineProvider
          theme={theme}
          cssVariablesResolver={cssVariablesResolver}
          defaultColorScheme="auto"
        >
          {children}
        </MantineProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  )
}

// Shown by the SPA fallback page (used offline) while the page's code loads.
export function HydrateFallback() {
  return (
    <Center mih="100vh">
      <Loader aria-label="Loading" />
    </Center>
  )
}

export function ErrorBoundary({ error }) {
  return (
    <Center mih="100vh" p="md">
      <ErrorScreen error={error} />
    </Center>
  )
}
