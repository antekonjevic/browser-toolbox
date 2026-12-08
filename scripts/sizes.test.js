import { describe, expect, it } from 'vitest'
import { checkSizes, measure, staticClosure } from './sizes.js'

// A small manifest shaped like the real one.
const manifest = {
  'entry.client.tsx': { file: 'assets/entry.js', isEntry: true, imports: ['_react.js'] },
  'src/root.jsx': {
    file: 'assets/root.js',
    isEntry: true,
    imports: ['_react.js'],
    css: ['assets/root.css'],
  },
  '_react.js': { file: 'assets/react.js' },
  '_parts.js': { file: 'assets/parts.js', imports: ['_react.js'] },
  '_base64.js': { file: 'assets/base64.js' },
  'src/toolkit/TransformTool.jsx': {
    file: 'assets/TransformTool.js',
    isDynamicEntry: true,
    imports: ['_parts.js'],
  },
  'src/tools/encoding/base64-encode/tool.js': {
    file: 'assets/tool-a.js',
    isDynamicEntry: true,
    imports: ['_base64.js'],
  },
  'src/tools/text/word-counter/tool.js': { file: 'assets/tool-b.js', isDynamicEntry: true },
  'src/tools/text/word-counter/View.jsx': {
    file: 'assets/Tool-b.js',
    isDynamicEntry: true,
    imports: ['_parts.js', 'src/tools/text/word-counter/tool.js'],
    css: ['assets/Tool-b.css'],
  },
}

const sizes = {
  'assets/entry.js': 1000,
  'assets/root.js': 2000,
  'assets/root.css': 500,
  'assets/react.js': 10000,
  'assets/parts.js': 300,
  'assets/base64.js': 40,
  'assets/TransformTool.js': 200,
  'assets/tool-a.js': 20,
  'assets/tool-b.js': 60,
  'assets/Tool-b.js': 400,
  'assets/Tool-b.css': 30,
}

describe('staticClosure', () => {
  it('follows static imports', () => {
    expect([...staticClosure(manifest, ['src/tools/text/word-counter/View.jsx'])].sort()).toEqual([
      '_parts.js',
      '_react.js',
      'src/tools/text/word-counter/View.jsx',
      'src/tools/text/word-counter/tool.js',
    ])
  })

  it('fails loudly on a key the manifest lacks', () => {
    expect(() => staticClosure(manifest, ['src/gone.jsx'])).toThrow(/not in the build manifest/)
  })
})

describe('measure', () => {
  it('counts shared code once, and each tool beyond it', () => {
    const tools = [
      { slug: 'base64-encode', folder: 'encoding/base64-encode', kind: 'transform' },
      { slug: 'word-counter', folder: 'text/word-counter', kind: 'custom' },
    ]
    expect(measure(manifest, tools, (file) => sizes[file])).toEqual({
      shared: 1000 + 2000 + 500 + 10000,
      tools: [
        { slug: 'base64-encode', bytes: 20 + 40 + 200 + 300 },
        { slug: 'word-counter', bytes: 400 + 30 + 60 + 300 },
      ],
    })
  })
})

describe('checkSizes', () => {
  const limits = { sharedKb: 1, toolKb: 2 }

  it('passes within the limits', () => {
    expect(checkSizes({ shared: 1024, tools: [{ slug: 'a', bytes: 2048 }] }, limits, {})).toEqual(
      [],
    )
  })

  it('names what is over, and honours exceptions', () => {
    const measured = {
      shared: 1025,
      tools: [
        { slug: 'a', bytes: 2049 },
        { slug: 'big', bytes: 5000 },
      ],
    }
    expect(checkSizes(measured, limits, { big: 5 })).toEqual([
      'Shared code is 1.0 KB gzipped; the limit is 1 KB.',
      'a loads 2.0 KB gzipped of its own; the limit is 2 KB.',
    ])
  })
})
