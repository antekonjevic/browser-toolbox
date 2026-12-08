// Every tool's meta.js, collected at build time. This module is part of the
// shared code on every page (sidebar, search, routes), so meta.js files stay small.
// A tool's category is the folder it is in: src/tools/{category}/{slug}/.
import { categories } from './categories.js'
import { buildRegistry, slugFromSplat } from './registry.js'

const files = import.meta.glob('../tools/*/*/meta.js', { eager: true, import: 'default' })
const metas = Object.entries(files).map(([file, meta]) => ({
  ...meta,
  category: file.split('/').at(-3),
}))

export const { tools, bySlug, groups } = buildRegistry(metas, categories)

/** The tool for a catch-all route value such as "base64-encode/", or null. */
export function findTool(splat) {
  const slug = slugFromSplat(splat)
  return (slug && bySlug.get(slug)) ?? null
}
