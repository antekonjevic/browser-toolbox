import { describe, expect, it } from 'vitest'
import { bySlug, findTool, groups, tools } from './all-tools.js'

describe('all tools', () => {
  it('takes each tool’s category from the folder it is in', () => {
    expect(bySlug.get('base64-encode').category).toBe('encoding')
    expect(bySlug.get('json-diff').category).toBe('formatting')
    expect(tools.every((tool) => typeof tool.category === 'string')).toBe(true)
    expect(groups.flatMap((group) => group.tools)).toHaveLength(tools.length)
  })

  it('finds a tool from a route value', () => {
    expect(findTool('base64-encode/').slug).toBe('base64-encode')
    expect(findTool('base64-encode').title).toBe('Base64 encode')
    expect(findTool('no-such-tool/')).toBeNull()
    expect(findTool('')).toBeNull()
    expect(findTool()).toBeNull()
  })
})
