import { useEffect } from 'react'
import { useParams } from 'react-router'
import { ErrorScreen } from '#site/ErrorScreen.jsx'
import { NotFound } from '#site/NotFound.jsx'
import { ToolPage } from '#site/ToolPage.jsx'
import { forgetFailedLoads } from '#toolkit/ToolArea.jsx'
import { toolPath } from '#site/registry.js'
import { pageMeta, toolJsonLd } from '#site/seo.js'
import { findTool } from '#site/all-tools.js'

export function meta({ params }) {
  const tool = findTool(params['*'])
  if (!tool) {
    return pageMeta({
      title: 'Page not found',
      description: 'There is no tool at this address.',
      noindex: true,
    })
  }
  const path = toolPath(tool.slug)
  return pageMeta({
    title: tool.title,
    description: tool.description,
    path,
    jsonLd: toolJsonLd(tool, path),
  })
}

export default function Page() {
  const params = useParams()
  const tool = findTool(params['*'])
  return tool ? <ToolPage key={tool.slug} tool={tool} /> : <NotFound />
}

// Errors in a tool page, such as its code failing to load, show inside the
// site's layout, so the sidebar and search still work.
export function ErrorBoundary({ error }) {
  useEffect(() => forgetFailedLoads(), [])
  return <ErrorScreen error={error} />
}
