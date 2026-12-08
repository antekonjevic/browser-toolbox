import { Center, Loader } from '@mantine/core'
import { Suspense, use } from 'react'

// Each tool's code and each kind's interface is its own chunk, loaded only on
// the tool's page. The build waits for them while prerendering, so the
// interface is in the static HTML too.
const toolModules = import.meta.glob('../tools/*/*/tool.js')
const customInterfaces = import.meta.glob('../tools/*/*/View.jsx')
const kindInterfaces = {
  transform: () => import('./TransformTool.jsx'),
  generate: () => import('./GenerateTool.jsx'),
  calculate: () => import('./CalculateTool.jsx'),
}

async function loadTool(meta) {
  const folder = `../tools/${meta.category}/${meta.slug}`
  if (meta.kind === 'custom') {
    const { default: Interface } = await customInterfaces[`${folder}/View.jsx`]()
    return { Interface, tool: null }
  }
  const [tool, { default: Interface }] = await Promise.all([
    toolModules[`${folder}/tool.js`](),
    kindInterfaces[meta.kind](),
  ])
  return { Interface, tool }
}

// One load per tool, kept so that later visits render at once. A failed load
// stays failed while React retries the render (forgetting it there would
// download again on every retry, in a loop). The error screen calls
// forgetFailedLoads, so that coming back to the page later tries again.
const loads = new Map()
const failed = new Set()
function loadOnce(meta) {
  if (!loads.has(meta.slug)) {
    const load = loadTool(meta)
    load.catch(() => failed.add(meta.slug))
    loads.set(meta.slug, load)
  }
  return loads.get(meta.slug)
}

export function forgetFailedLoads() {
  for (const slug of failed) loads.delete(slug)
  failed.clear()
}

function LoadedTool({ meta }) {
  const { Interface, tool } = use(loadOnce(meta))
  return <Interface meta={meta} tool={tool} />
}

/** The tool's own interface, loaded on demand. Load errors go to the route's error screen. */
export function ToolArea({ meta }) {
  return (
    <Suspense
      fallback={
        <Center mih={200}>
          <Loader aria-label="Loading the tool" />
        </Center>
      }
    >
      <LoadedTool meta={meta} />
    </Suspense>
  )
}
