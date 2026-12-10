// The tests every tool gets without writing them: the folder check, the
// examples, edge and invalid inputs, and round trips. They are generated from
// the tool folders.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readTable } from '../scripts/csv.js'
import { toolFolders } from '../scripts/tool-folders.js'
import { categories } from '#site/categories.js'
import { FIELD_TYPES, defaultValues } from '#toolkit/fields.js'
import { filterEntries } from '#toolkit/reference.js'
import { cryptoRandom, seededRandom } from '#lib/crypto/random.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const toolsDir = path.join(root, 'src/tools')
const has = (tool, file) => existsSync(path.join(toolsDir, tool.category, tool.folder, file))

const KINDS = ['transform', 'generate', 'calculate', 'custom']
const META_KEYS = [
  'slug',
  'title',
  'description',
  'kind',
  'keywords',
  'related',
  'inverse',
  'roundTrip',
  'notice',
  'aliases',
]
// Tests run at a fixed time unless an example sets its own `now`.
const FIXED_NOW = '2026-01-01T00:00:00Z'
const EDGE_INPUTS = ['', '👍🏽 café 漢字 עברית', 'x'.repeat(100_000)]

const rows = readTable(readFileSync(path.join(root, 'tools.csv'), 'utf8'))
const csv = new Map(rows.map((row) => [row.slug, row]))
const categoryIds = new Set(categories.map((category) => category.id))

const tools = await Promise.all(
  // `folder` is the tool's own folder name; its parent folder is its category.
  toolFolders().map(async ({ slug, category }) => ({
    folder: slug,
    category,
    meta: (await import(`../src/tools/${category}/${slug}/meta.js`)).default,
    module: await import(`../src/tools/${category}/${slug}/tool.js`),
  })),
)
const bySlug = new Map(tools.map((tool) => [tool.meta.slug, tool]))

/** Passes when `run` returns or resolves, or throws or rejects with a ToolError. */
async function resultOrToolError(run) {
  try {
    return { value: await run() }
  } catch (error) {
    expect(error.name, `unexpected error: ${error.stack}`).toBe('ToolError')
    return { error }
  }
}

async function expectToolError(run) {
  await expect((async () => run())()).rejects.toMatchObject({ name: 'ToolError' })
}

function checkFields(fields) {
  expect(Array.isArray(fields)).toBe(true)
  const ids = fields.map((field) => field.id)
  expect(new Set(ids).size, 'field ids are unique').toBe(ids.length)
  for (const field of fields) {
    expect(typeof field.id).toBe('string')
    expect(FIELD_TYPES).toContain(field.type)
    expect(field.label, `${field.id} has a label`).toEqual(expect.any(String))
    expect('default' in field, `${field.id} has a default`).toBe(true)
    if (field.type === 'select' || field.type === 'segmented') {
      expect(field.data.map((item) => item.value)).toContain(field.default)
    }
    if (field.type === 'chips') {
      const choices = field.data.map((item) => item.value)
      expect(new Set(choices).size, `${field.id} has no choice twice`).toBe(choices.length)
      for (const value of field.default) expect(choices).toContain(value)
    }
    if (['text', 'password', 'textarea', 'color', 'datetime', 'date'].includes(field.type)) {
      expect(typeof field.default).toBe('string')
    }
    if (field.type === 'items') expect(Array.isArray(field.default)).toBe(true)
    if (field.type === 'switch') expect(typeof field.default).toBe('boolean')
    if (field.type === 'number') {
      // A number that may be left empty (in a form) starts empty.
      if (field.optional)
        expect(field.default === null || typeof field.default === 'number').toBe(true)
      else expect(typeof field.default).toBe('number')
    }
  }
}

const knownKeys = (object, fields) => {
  const ids = fields.map((field) => field.id)
  for (const key of Object.keys(object ?? {})) expect(ids).toContain(key)
}

describe('tools.csv', () => {
  it('says done for every tool that has a folder, and for no other', () => {
    const done = rows.filter((row) => row.status === 'done').map((row) => row.slug)
    expect(done.sort()).toEqual([...bySlug.keys()].sort())
  })

  it('knows four statuses and gives a reason for what is not built', () => {
    for (const row of rows) {
      expect(['done', 'planned', 'parked', 'dropped'], row.slug).toContain(row.status)
      if (row.status === 'parked' || row.status === 'dropped') {
        expect(row.notes, row.slug).not.toBe('')
        expect(row.notes, row.slug).not.toContain('?')
      }
    }
  })
})

describe('every tool folder', () => {
  const descriptions = new Map()
  const titles = new Map()
  for (const { meta } of tools) {
    descriptions.set(meta.description, (descriptions.get(meta.description) ?? 0) + 1)
    titles.set(meta.title, (titles.get(meta.title) ?? 0) + 1)
  }

  describe.each(tools)('$folder', ({ folder, category, meta, module }) => {
    const tool = { folder, category }
    it('has the required metadata and nothing unknown', () => {
      for (const key of ['slug', 'title', 'description', 'kind']) {
        expect(meta[key], key).toEqual(expect.any(String))
      }
      expect(meta.keywords.every((keyword) => typeof keyword === 'string')).toBe(true)
      expect(Array.isArray(meta.related)).toBe(true)
      for (const key of Object.keys(meta)) expect(META_KEYS).toContain(key)
    })

    it('follows the slug rules and is a done row in tools.csv', () => {
      expect(meta.slug).toBe(folder)
      expect(meta.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+){0,3}$/)
      const row = csv.get(meta.slug)
      expect(row, 'row in tools.csv').toBeDefined()
      expect(row.status).toBe('done')
      expect(meta.title).toBe(row.title)
      expect(category, 'the category folder').toBe(row.category)
      expect(meta.kind).toBe(row.kind)
    })

    it('has a valid category and kind', () => {
      expect(categoryIds.has(category)).toBe(true)
      expect(KINDS).toContain(meta.kind)
    })

    it('has a unique title and a unique description of 50 to 160 characters', () => {
      expect(titles.get(meta.title)).toBe(1)
      expect(descriptions.get(meta.description)).toBe(1)
      expect(meta.description.length).toBeGreaterThanOrEqual(50)
      expect(meta.description.length).toBeLessThanOrEqual(160)
    })

    it('links only to real tools', () => {
      expect(new Set(meta.related).size).toBe(meta.related.length)
      // A related tool may still be planned; the page shows only built ones.
      for (const slug of meta.related) {
        expect(slug).not.toBe(meta.slug)
        expect(['done', 'planned'].includes(csv.get(slug)?.status), `related tool ${slug}`).toBe(
          true,
        )
      }
      if (meta.inverse) {
        expect(bySlug.get(meta.inverse)?.meta.inverse, 'the inverse links back').toBe(meta.slug)
      }
      if (meta.roundTrip) expect(meta.inverse).toBeDefined()
      for (const alias of meta.aliases ?? []) {
        expect(bySlug.has(alias), `alias ${alias} is not a tool`).toBe(false)
      }
    })

    it('has the files and exports its kind needs', () => {
      expect(has(tool, 'View.jsx')).toBe(meta.kind === 'custom')
      const examples = module.examples ?? []
      if (meta.kind === 'custom') {
        expect(examples.length > 0 || has(tool, 'tool.e2e.js')).toBe(true)
        // A form (FormTool): fields in, a result out.
        if (module.build) {
          checkFields(module.fields)
          expect(examples.length).toBeGreaterThan(0)
          for (const example of examples) {
            knownKeys(example.values, module.fields)
            // What the result is checked against: all of it, a pattern, or some of its parts.
            const checked =
              'output' in example ||
              example.pattern instanceof RegExp ||
              Object.keys(example.includes ?? {}).length > 0
            expect(checked).toBe(true)
          }
          // The generated browser test checks a random result by its shape.
          if (module.again && !has(tool, 'tool.e2e.js')) {
            expect(examples[0].pattern).toBeInstanceOf(RegExp)
          }
        }
        return
      }
      expect(examples.length).toBeGreaterThan(0)
      if (meta.kind === 'transform') {
        expect(module.run).toBeTypeOf('function')
        expect(module.inputHint ?? '').toBeTypeOf('string')
        checkFields(module.options ?? [])
        for (const example of examples) {
          expect(example.input).toBeTypeOf('string')
          expect(example.output).toBeTypeOf('string')
          knownKeys(example.options, module.options ?? [])
          // A tool that uses randomness fixes it in its examples.
          if (module.again) expect(example.seed).toBeTypeOf('number')
        }
        // The browser test checks the first example's shape, not its exact output.
        if (module.again || examples[0].now) expect(examples[0].pattern).toBeInstanceOf(RegExp)
      }
      if (meta.kind === 'generate') {
        expect(module.generate).toBeTypeOf('function')
        // A result of several parts names each of them.
        for (const label of module.outputLabels ?? []) expect(label).toBeTypeOf('string')
        checkFields(module.options ?? [])
        for (const example of examples) {
          expect(example.seed).toBeTypeOf('number')
          expect(example.pattern).toBeInstanceOf(RegExp)
          knownKeys(example.options, module.options ?? [])
        }
      }
      if (meta.kind === 'calculate') {
        expect(module.calculate).toBeTypeOf('function')
        checkFields(module.inputs)
        expect(module.outputs.length).toBeGreaterThan(0)
        for (const output of module.outputs) {
          expect(output.id).toBeTypeOf('string')
          expect(output.label).toBeTypeOf('string')
        }
        for (const example of examples) {
          knownKeys(example.values, module.inputs)
          expect(Object.keys(example.results).sort()).toEqual(
            module.outputs.map((output) => output.id).sort(),
          )
        }
      }
    })
  })

  it('has no alias used twice', () => {
    const aliases = tools.flatMap(({ meta }) => meta.aliases ?? [])
    expect(new Set(aliases).size).toBe(aliases.length)
  })
})

const ofKind = (kind) => tools.filter(({ meta }) => meta.kind === kind)

describe.each(ofKind('transform'))('transform: $folder', ({ meta, module }) => {
  const defaults = defaultValues(module.options ?? [])
  const run = (input, options, seed = 1, now = FIXED_NOW) =>
    module.run(
      input,
      { ...defaults, ...options },
      module.again ? seededRandom(seed) : undefined,
      new Date(now),
    )

  it.each(module.examples)('example $#', async (example) => {
    const output = await run(example.input, example.options, example.seed, example.now)
    expect(output).toBe(example.output)
  })

  it.runIf(module.again)('gives a result with real randomness', async () => {
    const [{ input, options }] = module.examples
    const output = await module.run(input, { ...defaults, ...options }, cryptoRandom())
    expect(output).toBeTypeOf('string')
  })

  it.each(EDGE_INPUTS.map((input) => [input.slice(0, 20), input]))(
    'returns text or a ToolError for %j',
    async (_, input) => {
      const { value } = await resultOrToolError(() => run(input))
      if (value !== undefined) expect(value).toBeTypeOf('string')
    },
  )

  it.each(module.invalid ?? [])('rejects invalid input $#', async (entry) => {
    const { input, options } = typeof entry === 'string' ? { input: entry } : entry
    await expectToolError(() => run(input, options))
  })

  it.runIf(meta.roundTrip)('round trip: the inverse restores each example', async () => {
    const inverse = bySlug.get(meta.inverse).module
    const inverseFields = inverse.options ?? []
    for (const example of module.examples) {
      // Options both tools have, such as a cipher's shift, carry over.
      const shared = Object.fromEntries(
        Object.entries(example.options ?? {}).filter(([id]) =>
          inverseFields.some((field) => field.id === id),
        ),
      )
      const options = { ...defaultValues(inverseFields), ...shared }
      expect(await inverse.run(example.output, options)).toBe(example.input)
    }
  })
})

describe.each(ofKind('generate'))('generate: $folder', ({ module }) => {
  const defaults = defaultValues(module.options ?? [])
  const generate = (options, random, now = FIXED_NOW) =>
    module.generate({ ...defaults, ...options }, random, new Date(now))

  it.each(module.examples)('example $#, with a fixed seed', async (example) => {
    const output = await generate(example.options, seededRandom(example.seed), example.now)
    // Keys the browser makes itself cannot be seeded: such an example has a pattern only.
    if ('output' in example) expect(output).toBe(example.output)
    expect(output).toMatch(example.pattern)
    // The page cuts a result of several parts at the empty lines.
    if (module.outputLabels) {
      expect(output.split('\n\n')).toHaveLength(module.outputLabels.length)
    }
  })

  it.each(module.examples)('example $#, with real randomness', async (example) => {
    expect(await generate(example.options, cryptoRandom(), example.now)).toMatch(example.pattern)
  })

  it('returns text or a ToolError with the default options', async () => {
    const { value } = await resultOrToolError(() => generate({}, seededRandom(1)))
    if (value !== undefined) expect(value).toBeTypeOf('string')
  })

  it.each(module.invalid ?? [])('rejects invalid options $#', async ({ options }) => {
    await expectToolError(() => generate(options, seededRandom(1)))
  })
})

const forms = ofKind('custom').filter(({ module }) => module.build)

describe.each(forms)('form: $folder', ({ module }) => {
  const defaults = defaultValues(module.fields)
  const build = (values, seed = 1, now = FIXED_NOW) =>
    module.build({ ...defaults, ...values }, seededRandom(seed), new Date(now))
  // What the page waits for before it runs the tool (FormTool).
  const waits = module.fields.some(
    (field) =>
      (!field.show || field.show(defaults)) &&
      field.required &&
      (field.default === '' || field.default.length === 0),
  )

  it.each(module.examples)('example $#', async (example) => {
    const output = await build(example.values, example.seed, example.now)
    if ('output' in example) expect(output).toEqual(example.output)
    // A result too long to write out, such as an image, is checked by its parts.
    if (example.includes) expect(output).toMatchObject(example.includes)
    if (example.pattern) expect(output).toMatch(example.pattern)
  })

  // The page describes the first example from its values; rows of fields need words of their own.
  it('says what the first example holds', () => {
    const [first] = module.examples
    const rows = Object.values(first.values).some(
      (value) => Array.isArray(value) && value.some((one) => typeof one === 'object'),
    )
    expect(rows ? first.note : '').toBeTypeOf('string')
  })

  it.runIf(!waits)('gives a result or a ToolError for the default values', async () => {
    const { value, error } = await resultOrToolError(() => build({}))
    expect(value !== undefined || error !== undefined).toBe(true)
  })

  // Code with a preview (PreviewTool): the code is shown, and it is what the preview draws.
  it.runIf(module.preview)('gives code and the markup to preview it with', async () => {
    expect(module.outputLabel).toBeTypeOf('string')
    for (const example of module.examples) {
      const result = await build(example.values, example.seed, example.now)
      expect(result.text).toBeTypeOf('string')
      expect(result.html).toBeTypeOf('string')
    }
  })

  it('shows only fields that exist, and decides it from the values alone', () => {
    for (const field of module.fields) {
      if (field.show) expect(field.show(defaults)).toBeTypeOf('boolean')
    }
  })

  it.each(module.invalid ?? [])('rejects invalid values $#', async ({ values }) => {
    await expectToolError(() => build(values))
  })
})

// A table to look things up in (ReferenceTool).
const references = ofKind('custom').filter(({ module }) => module.entries)

describe.each(references)('reference: $folder', ({ module }) => {
  const [first] = module.columns

  it('has a value for every column of every entry', () => {
    expect(module.noun).toBeTypeOf('string')
    for (const entry of module.entries) {
      for (const column of module.columns) {
        expect(entry[column.id], JSON.stringify(entry)).toBeTypeOf('string')
        expect(entry[column.id]).not.toBe('')
      }
    }
  })

  it('keeps the entries of a group together', () => {
    const groups = module.entries.map((entry) => entry.group)
    const starts = groups.filter((group, i) => group !== groups[i - 1])
    expect(new Set(starts).size).toBe(starts.length)
  })

  it.each(module.examples)('finds "$query"', ({ query, count, first: top }) => {
    const found = filterEntries(module, query)
    expect(found).toHaveLength(count)
    expect(found[0][first.id]).toBe(top)
  })
})

describe.each(ofKind('calculate'))('calculate: $folder', ({ module }) => {
  const defaults = defaultValues(module.inputs)
  const calculate = (values) => module.calculate({ ...defaults, ...values })

  function expectResults(results) {
    for (const output of module.outputs) {
      const value = results[output.id]
      if (typeof value === 'number') expect(Number.isFinite(value), output.id).toBe(true)
      else expect(value, output.id).toBeTypeOf('string')
    }
  }

  it.each(module.examples)('example $#', async (example) => {
    const results = await calculate(example.values)
    for (const [id, expected] of Object.entries(example.results)) {
      if (typeof expected === 'number') expect(results[id], id).toBeCloseTo(expected, 9)
      else expect(results[id], id).toBe(expected)
    }
  })

  it('gives every result for the default values', async () => {
    expectResults(await calculate({}))
  })

  it('gives finite results or a ToolError when every number is 0', async () => {
    const zeros = Object.fromEntries(
      module.inputs.filter((input) => input.type === 'number').map((input) => [input.id, 0]),
    )
    const { value } = await resultOrToolError(() => calculate(zeros))
    if (value !== undefined) expectResults(value)
  })

  it('shows only inputs that exist, and decides it from the values alone', () => {
    for (const input of module.inputs) {
      if (input.show) expect(input.show(defaults)).toBeTypeOf('boolean')
    }
  })

  it.each(module.invalid ?? [])('rejects invalid values $#', async ({ values }) => {
    await expectToolError(() => calculate(values))
  })
})
