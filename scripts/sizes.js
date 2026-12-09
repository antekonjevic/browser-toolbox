// Size limits, measured from Vite's build manifest.
//
// - Shared code: what every page loads (the entry, the root and both route
//   modules, with everything they import, plus their CSS).
// - A tool: what its page loads on top of the shared code (its tool.js or
//   View.jsx, the shared interface for its kind, and their libraries).

export const LIMITS = { sharedKb: 300, toolKb: 50 }

// Tools allowed over toolKb, each with its own limit in KB. yaml-to-toml and
// toml-to-yaml load both the yaml and the smol-toml library; qr-code-reader
// loads a QR decoder of 46 KB.
export const TOOL_SIZE_EXCEPTIONS = {
  'yaml-to-toml': 55,
  'toml-to-yaml': 55,
  'qr-code-reader': 55,
}

// The shared interface each kind loads (src/toolkit/ToolArea.jsx).
export const KIND_INTERFACES = {
  transform: 'src/toolkit/TransformTool.jsx',
  generate: 'src/toolkit/GenerateTool.jsx',
  calculate: 'src/toolkit/CalculateTool.jsx',
  custom: null,
}

/** Manifest keys reachable from `keys` through static imports. */
export function staticClosure(manifest, keys) {
  const seen = new Set()
  const visit = (key) => {
    if (seen.has(key)) return
    if (!manifest[key]) throw new Error(`${key} is not in the build manifest`)
    seen.add(key)
    for (const imported of manifest[key].imports ?? []) visit(imported)
  }
  keys.forEach(visit)
  return seen
}

/** Every file (JS and CSS) that the given manifest keys stand for. */
function filesOf(manifest, keys) {
  const files = new Set()
  for (const key of keys) {
    files.add(manifest[key].file)
    for (const css of manifest[key].css ?? []) files.add(css)
  }
  return files
}

/**
 * Measures the shared code and each tool. `tools` lists { slug, folder, kind },
 * with `folder` as "{category}/{slug}"; `sizeOf(file)` returns a file's size in
 * bytes, gzipped.
 */
export function measure(manifest, tools, sizeOf) {
  const entries = Object.keys(manifest).filter((key) => manifest[key].isEntry)
  const sharedKeys = staticClosure(manifest, entries)
  const sharedFiles = filesOf(manifest, sharedKeys)
  const total = (files) => [...files].reduce((sum, file) => sum + sizeOf(file), 0)

  const measured = tools.map(({ slug, folder, kind }) => {
    const roots =
      kind === 'custom'
        ? [`src/tools/${folder}/View.jsx`]
        : [`src/tools/${folder}/tool.js`, KIND_INTERFACES[kind]]
    const files = filesOf(manifest, staticClosure(manifest, roots))
    for (const file of sharedFiles) files.delete(file)
    return { slug, bytes: total(files) }
  })
  return { shared: total(sharedFiles), tools: measured }
}

/** Messages for every limit that is exceeded; empty when all is well. */
export function checkSizes({ shared, tools }, limits = LIMITS, exceptions = TOOL_SIZE_EXCEPTIONS) {
  const kb = (bytes) => (bytes / 1024).toFixed(1)
  const problems = []
  if (shared > limits.sharedKb * 1024) {
    problems.push(`Shared code is ${kb(shared)} KB gzipped; the limit is ${limits.sharedKb} KB.`)
  }
  for (const { slug, bytes } of tools) {
    const limit = exceptions[slug] ?? limits.toolKb
    if (bytes > limit * 1024) {
      problems.push(`${slug} loads ${kb(bytes)} KB gzipped of its own; the limit is ${limit} KB.`)
    }
  }
  return problems
}
