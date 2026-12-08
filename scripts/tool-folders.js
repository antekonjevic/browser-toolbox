// Node-side view of the tool folders, for the build (prerender list, sitemap,
// size limits) and the tests. The app itself uses src/site/all-tools.js.
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const toolsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/tools')

const folders = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)

/**
 * Every tool folder that contains a meta.js, as { slug, category, folder },
 * sorted by slug. Tools live at src/tools/{category}/{slug}/, and `folder` is
 * "{category}/{slug}".
 */
export function toolFolders(dir = toolsDir) {
  if (!existsSync(dir)) return []
  return folders(dir)
    .flatMap((category) =>
      folders(path.join(dir, category))
        .filter((slug) => existsSync(path.join(dir, category, slug, 'meta.js')))
        .map((slug) => ({ slug, category, folder: `${category}/${slug}` })),
    )
    .sort((a, b) => (a.slug < b.slug ? -1 : 1))
}

/** Slugs of all tools, sorted. */
export const toolSlugs = (dir = toolsDir) => toolFolders(dir).map((tool) => tool.slug)

/** Every page address the site has, with trailing slashes. */
export function sitePaths(dir = toolsDir) {
  return ['/', ...toolSlugs(dir).map((slug) => `/${slug}/`)]
}
