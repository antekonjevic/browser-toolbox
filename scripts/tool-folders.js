// Node-side view of the tool folders, for the build (prerender list, sitemap)
// and the browser tests (route list). The app itself uses src/registry.js.
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const toolsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/tools')

/** Slugs of all tool folders that contain a meta.js, sorted. */
export function toolSlugs(dir = toolsDir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(dir, entry.name, 'meta.js')))
    .map((entry) => entry.name)
    .sort()
}

/** Every page address the site has, with trailing slashes. */
export function sitePaths(dir = toolsDir) {
  return ['/', ...toolSlugs(dir).map((slug) => `/${slug}/`)]
}
