// Every tool's meta.js, collected at build time. This module is part of the
// shared code on every page (sidebar, search, routes), so meta.js files stay small.
import { categories } from './categories.js'
import { buildRegistry, slugFromSplat } from './lib/registry.js'

const metas = import.meta.glob('./tools/*/meta.js', { eager: true, import: 'default' })

export const { tools, bySlug, groups } = buildRegistry(Object.values(metas), categories)

/** The tool for a catch-all route value such as "base64-encode/", or null. */
export function findTool(splat) {
  const slug = slugFromSplat(splat)
  return (slug && bySlug.get(slug)) ?? null
}
