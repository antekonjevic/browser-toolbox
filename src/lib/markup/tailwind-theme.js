// A Tailwind CSS theme between its two forms: the theme object of a version 3
// tailwind.config.js, and the @theme variables of version 4.
import { readConfigObject } from '#lib/codegen/js-literal.js'
import { ToolError } from '#toolkit/tool-error.js'
import { cssTree } from './css.js'
import { jsKey, jsString, styleKey } from './style-object.js'

// Theme keys of version 3 and the variable names that replace them.
const NAMESPACES = {
  colors: 'color',
  fontFamily: 'font',
  fontSize: 'text',
  fontWeight: 'font-weight',
  letterSpacing: 'tracking',
  lineHeight: 'leading',
  screens: 'breakpoint',
  spacing: 'spacing',
  borderRadius: 'radius',
  boxShadow: 'shadow',
  dropShadow: 'drop-shadow',
  blur: 'blur',
  maxWidth: 'container',
  transitionTimingFunction: 'ease',
  animation: 'animate',
  aspectRatio: 'aspect',
}

// The settings a size or a font can carry with it.
const MODIFIERS = {
  lineHeight: 'line-height',
  letterSpacing: 'letter-spacing',
  fontWeight: 'font-weight',
  fontFeatureSettings: 'font-feature-settings',
  fontVariationSettings: 'font-variation-settings',
}

// brandBlue is brand-blue in a variable name, as Tailwind itself writes it.
const kebab = (name) => name.replace(/([a-z])([A-Z])/g, (_, a, b) => `${a}-${b.toLowerCase()}`)
// backgroundColor is background-color, and WebkitTransform is -webkit-transform.
const cssProperty = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
const isPlain = (node) => node.type === 'string' || node.type === 'number'

// ------------------------------------------------------------- 3 → 4

const CONFIG_KEYS = ['content', 'theme', 'plugins', 'darkMode', 'prefix', 'important', 'presets']

const REASONS = {
  content: 'Tailwind 4 finds your files itself. Add @source for any it misses.',
  presets: 'convert each preset on its own, then @import its CSS.',
  safelist: 'use @source inline("…") for classes that must always be there.',
  corePlugins: 'Tailwind 4 cannot turn off its own utilities.',
  separator: 'Tailwind 4 always uses a colon.',
}

export function tailwindV3ToV4(text) {
  const root = readConfigObject(text)
  const notes = []
  const skip = (path, reason) => notes.push(`${path}: ${reason}`)
  const shown = (node) => {
    const code = node.text.replace(/\s+/g, ' ')
    return code.length > 40 ? `${code.slice(0, 40)}…` : code
  }
  const notPlain = (path, node) =>
    skip(path, `not a plain value${node.type === 'raw' ? ` (${shown(node)})` : ''}.`)
  /** The members with a name. A spread, a computed key or a method is reported by its code. */
  const named = (path, node) =>
    node.members.filter((item) => {
      if (item.key === null) skip(path, `“${shown(item.value)}” is left out.`)
      return item.key !== null
    })

  // A pasted theme object, without the config around it, works too.
  const whole = root.members.some((item) => CONFIG_KEYS.includes(item.key))
  const config = whole ? root : { type: 'object', members: [{ key: 'theme', value: root }] }

  let options = ''
  const plugins = []
  const variants = []
  const variables = []
  const keyframes = []

  const valueOf = (node) =>
    node.type === 'array'
      ? node.items.every(isPlain) && node.items.map((item) => item.value).join(', ')
      : isPlain(node) && String(node.value)

  /** The variables of one theme key. `parts` is the path below the key. */
  const collect = (path, namespace, node, parts, out) => {
    if (node.type === 'object') {
      for (const item of named(path, node)) {
        const at = `${path}.${item.key}`
        if (!/^[\w.-]+$/.test(item.key)) skip(at, 'this key cannot be part of a variable name.')
        else if (item.value.type === 'object' && namespace !== 'color') {
          skip(at, 'only a color can hold more values inside it.')
        } else collect(at, namespace, item.value, [...parts, item.key], out)
      }
      return
    }
    // ['1rem', '1.5'] and ['1rem', { lineHeight: '1.5' }] for a size, [[…fonts], { … }] for a font.
    const [first, second] = node.type === 'array' ? node.items : []
    const tuple =
      ['text', 'font'].includes(namespace) &&
      second !== undefined &&
      (second.type === 'object' || (namespace === 'text' && node.items.length === 2))
    const value = tuple ? valueOf(first) : valueOf(node)
    if (value === false) return notPlain(path, node)
    if (parts.length === 0) return skip(path, 'the values of a theme key need names.')
    // brand.DEFAULT is --color-brand, and 0.5 is written 0_5.
    const used = parts.filter((part, index) => part !== 'DEFAULT' || index < parts.length - 1)
    const name = ['-', namespace, ...used.map((part) => kebab(part.replace(/\./g, '_')))].join('-')
    // Tailwind 4 adds the opacity itself, so the placeholder for it becomes 1.
    out.push(`${name}: ${value.replace(/<alpha-value>/g, '1')};`)
    if (!tuple) return
    if (second.type !== 'object') return out.push(`${name}--line-height: ${second.value};`)
    for (const item of named(path, second)) {
      const at = `${path}.${item.key}`
      if (!Object.hasOwn(MODIFIERS, item.key)) skip(at, 'not a setting Tailwind 4 reads here.')
      else if (!isPlain(item.value)) notPlain(at, item.value)
      else out.push(`${name}--${MODIFIERS[item.key]}: ${item.value.value};`)
    }
  }

  /** The objects among the named members of an object; the rest are reported. */
  const objects = (path, node) =>
    named(path, node).filter((item) => {
      if (item.value.type !== 'object') notPlain(`${path}.${item.key}`, item.value)
      return item.value.type === 'object'
    })

  const frames = (path, node) => {
    if (node.type !== 'object') return notPlain(path, node)
    for (const animation of objects(path, node)) {
      const at = `${path}.${animation.key}`
      const steps = objects(at, animation.value).map((step) => {
        const declarations = named(`${at}.${step.key}`, step.value).filter((item) => {
          if (!isPlain(item.value)) notPlain(`${at}.${step.key}.${item.key}`, item.value)
          return isPlain(item.value)
        })
        const lines = declarations.map(
          (item) => `      ${cssProperty(item.key)}: ${item.value.value};`,
        )
        return `    ${step.key} {\n${lines.join('\n')}\n    }`
      })
      keyframes.push(`  @keyframes ${animation.key} {\n${steps.join('\n')}\n  }`)
    }
  }

  const theme = (path, node, replaces) => {
    if (node.type !== 'object') return notPlain(path, node)
    for (const item of named(path, node)) {
      const at = `${path}.${item.key}`
      if (item.key === 'extend') theme(at, item.value, false)
      else if (item.key === 'keyframes') frames(at, item.value)
      else if (Object.hasOwn(NAMESPACES, item.key)) {
        const namespace = NAMESPACES[item.key]
        const out = []
        collect(at, namespace, item.value, [], out)
        // A key outside extend replaces the defaults of Tailwind.
        if (replaces && item.value.type === 'object') out.unshift(`--${namespace}-*: initial;`)
        if (out.length) variables.push(out)
      } else skip(at, 'Tailwind 4 has no theme variable for this key.')
    }
  }

  for (const { key, value } of named('config', config)) {
    if (key === 'theme') theme('theme', value, true)
    else if (key === 'prefix' && value.type === 'string') {
      const prefix = value.value.replace(/[-_:]+$/, '')
      if (/^[a-z]+$/.test(prefix)) options += ` prefix(${prefix})`
      else skip('prefix', 'a prefix in Tailwind 4 is lower-case letters only.')
    } else if (key === 'important' && value.type === 'boolean') {
      if (value.value) options += ' important'
    } else if (key === 'darkMode') {
      const [mode, selector] = value.type === 'array' ? value.items : [value]
      const custom = selector?.type === 'string' ? selector.value : '.dark'
      // The two modes of Tailwind 3 differ in whether the element with the class counts.
      if (mode?.value === 'selector') {
        variants.push(`@custom-variant dark (&:where(${custom}, ${custom} *));`)
      } else if (mode?.value === 'class') variants.push(`@custom-variant dark (&:is(${custom} *));`)
      else if (mode?.value !== 'media')
        skip('darkMode', 'only the class and selector modes are converted.')
    } else if (key === 'plugins' && value.type === 'array') {
      value.items.forEach((plugin, index) => {
        const code = plugin.type === 'raw' ? plugin.text : ''
        const name = /^require\(\s*(['"])([^'"]+)\1\s*\)/.exec(code)
        if (!name) {
          const written = code ? ` (${shown(plugin)})` : ''
          return skip(
            `plugins[${index}]`,
            `only a plugin loaded with require() is converted${written}.`,
          )
        }
        plugins.push(`@plugin "${name[2]}";`)
        if (code.length > name[0].length) {
          skip(`plugins[${index}]`, `the options given to ${name[2]} are left out.`)
        }
      })
    } else skip(key, REASONS[key] ?? 'not converted.')
  }

  const groups = [...variables.map((group) => `  ${group.join('\n  ')}`), ...keyframes]
  const blocks = [`@import "tailwindcss"${options};`]
  if (plugins.length) blocks.push(plugins.join('\n'))
  if (variants.length) blocks.push(variants.join('\n'))
  if (groups.length) blocks.push(`@theme {\n${groups.join('\n\n')}\n}`)
  if (notes.length) {
    blocks.push(`/*\n  Not converted:\n${notes.map((note) => `  - ${note}`).join('\n')}\n*/`)
  }
  return blocks.join('\n\n')
}

// ------------------------------------------------------------- 4 → 3

// The longest name first: --font-weight-bold is a weight, not a font named "weight-bold".
const KEYS = Object.entries(NAMESPACES)
  .map(([key, namespace]) => [`--${namespace}`, key])
  .sort((a, b) => b[0].length - a[0].length)

// A name with nothing after it is the DEFAULT of these keys.
const WITH_DEFAULT = ['borderRadius', 'boxShadow', 'dropShadow', 'blur']

/** A piece of JavaScript that is written as it is. */
class Code {
  constructor(text) {
    this.text = text
  }
}

/** A size or a font, which may get its settings from later variables. */
class Sized {
  extras = new Map()
}

const keyText = (key) => (/^(0|[1-9]\d*)$/.test(key) ? key : jsKey(key))

function printInline(value) {
  if (value instanceof Code) return value.text
  if (typeof value === 'string') return jsString(value)
  if (Array.isArray(value)) return `[${value.map(printInline).join(', ')}]`
  const entries = [...value].map(([key, item]) => `${keyText(key)}: ${printInline(item)}`)
  return `{ ${entries.join(', ')} }`
}

/**
 * A value as JavaScript, laid out as Prettier does. A Map is an object: maps
 * keep the order of their keys, where an object would move the numbers to the
 * front. `column` is where the value starts, and an object in a list stays on
 * one line when it fits.
 */
function printJs(value, indent, column, listed) {
  const isMap = value instanceof Map
  const inline = isMap && !listed ? null : printInline(value)
  // The comma after the value counts too.
  if (inline !== null && (column + inline.length < 80 || typeof value === 'string')) return inline
  if (isMap) {
    const lines = [...value].map(([key, item]) => {
      const start = `${indent}  ${keyText(key)}: `
      return `${start}${printJs(item, `${indent}  `, start.length)},`
    })
    return lines.length ? `{\n${lines.join('\n')}\n${indent}}` : '{}'
  }
  const items = value.map(
    (item) => `${indent}  ${printJs(item, `${indent}  `, indent.length + 2, true)},`,
  )
  return `[\n${items.join('\n')}\n${indent}]`
}

/** Splits a font list at its commas, and takes the quotes off names that do not need them. */
function fontList(value) {
  const names = value.match(/("[^"]*"|'[^']*'|[^,])+/g).map((name) => name.trim())
  return names.map((name) => {
    const bare = /^(["'])(.*)\1$/.exec(name)?.[2]
    return bare !== undefined && /^[A-Za-z][\w-]*( [A-Za-z][\w-]*)*$/.test(bare) ? bare : name
  })
}

const keyOf = (property) =>
  KEYS.find(([start]) => property === start || property.startsWith(`${start}-`)) ?? []

export function tailwindV4ToV3(text) {
  if (text.trim() === '') throw new ToolError('There is no CSS to read.')
  const tree = cssTree(text)
  const notes = []
  const content = []
  const plugins = []
  const settings = new Map()
  const sections = { replace: new Map(), extend: new Map() }
  let found = false

  // --color-*: initial takes the defaults away, wherever in the theme it is written.
  const themes = tree.filter((node) => node.type === 'rule' && /^@theme\b/.test(node.head))
  const reset = new Set(
    themes
      .flatMap((rule) => rule.children)
      .filter((child) => child.type === 'declaration' && child.value === 'initial')
      .map(({ property }) =>
        property === '--*' ? '*' : `${keyOf(property)[0]}-*` === property && keyOf(property)[1],
      ),
  )

  const put = (key, name, value) => {
    const side = reset.has(key) || reset.has('*') ? sections.replace : sections.extend
    if (!side.has(key)) side.set(key, new Map())
    side.get(key).set(name, value)
    return value
  }

  const frames = (rule) => {
    const steps = new Map()
    for (const step of rule.children.filter((child) => child.type === 'rule')) {
      const declarations = step.children.filter((child) => child.type === 'declaration')
      steps.set(
        step.head,
        new Map(declarations.map((item) => [styleKey(item.property), item.value])),
      )
    }
    put('keyframes', rule.head.replace(/^@keyframes\s+/, ''), steps)
  }

  const variable = ({ property, value }) => {
    if (property.endsWith('*')) return
    const [prefix, key] = keyOf(property)
    if (!key) return notes.push(`${property}: Tailwind 3 has no theme key for this variable.`)
    if (value === 'initial') {
      return notes.push(`${property}: a config cannot take away a single default.`)
    }
    const [name, modifier] = property.slice(prefix.length + 1).split('--')
    // 0_5 is how a variable spells 0.5.
    const label = name.replace(/(\d)_(\d)/g, '$1.$2')
    if (name === '' && !WITH_DEFAULT.includes(key)) {
      return notes.push(`${property}: Tailwind 3 has no single value for ${key}.`)
    }
    if (!['fontSize', 'fontFamily'].includes(key)) return put(key, label || 'DEFAULT', value)
    const side = reset.has(key) || reset.has('*') ? sections.replace : sections.extend
    const entry = side.get(key)?.get(label) ?? put(key, label, new Sized())
    entry.property = entry.property ?? property
    if (modifier === undefined) entry.value = key === 'fontFamily' ? fontList(value) : value
    else entry.extras.set(styleKey(modifier), value)
  }

  for (const node of tree) {
    if (node.type === 'comment') continue
    const head = node.head ?? node.text ?? `${node.property}: ${node.value}`
    const quoted = /^@\w+\s+(?:url\()?(["'])(.*?)\1/.exec(head)?.[2]
    if (/^@import\b/.test(head) && /^tailwindcss(\/|$)/.test(quoted ?? '')) {
      found = true
      const after = head.slice(head.indexOf(quoted) + quoted.length)
      const prefix = /\bprefix\(\s*([\w-]+)\s*\)/.exec(after)
      if (prefix) settings.set('prefix', `${prefix[1]}-`)
      if (/\bimportant\b/.test(after)) settings.set('important', new Code('true'))
    } else if (/^@plugin\b/.test(head) && quoted) {
      found = true
      plugins.push(new Code(`require(${jsString(quoted)})`))
      if (node.type === 'rule') notes.push(`@plugin "${quoted}": its options are left out.`)
    } else if (/^@source\s+["']/.test(head) && node.type === 'statement') {
      found = true
      content.push(quoted)
    } else if (/^@custom-variant\s+dark\b/.test(head)) {
      found = true
      // &:where(.dark, .dark *) is the "selector" mode of Tailwind 3, and &:is(.dark *) its "class" mode.
      const [, where, selector] = /(where|is)\(\s*([^,()]+?)\s*(?:,|\*\s*\))/.exec(head) ?? []
      const mode = where === 'where' ? 'selector' : 'class'
      if (selector) settings.set('darkMode', selector === '.dark' ? mode : [mode, selector])
      else notes.push(`${head}: not a class Tailwind 3 can use for dark mode.`)
    } else if (themes.includes(node)) {
      found = true
      for (const child of node.children) {
        if (child.type === 'declaration') variable(child)
        else if (child.type === 'rule' && /^@keyframes\s/.test(child.head)) frames(child)
      }
    } else if (node.type === 'rule' && /^@keyframes\s/.test(head)) frames(node)
    else notes.push(`${head.replace(/\s+/g, ' ')}: not part of a Tailwind 3 config.`)
  }
  if (!found) {
    throw new ToolError('No @theme block or other Tailwind 4 rule was found in this CSS.')
  }

  // A size with settings is [size, { lineHeight }]; settings with no size are left out.
  for (const side of Object.values(sections)) {
    for (const [key, section] of side) {
      for (const [name, item] of section) {
        if (!(item instanceof Sized)) continue
        if (item.value !== undefined) {
          section.set(name, item.extras.size ? [item.value, item.extras] : item.value)
          continue
        }
        section.delete(name)
        notes.push(`${item.property}: left out, as the value it belongs to is not set.`)
      }
      if (section.size === 0) side.delete(key)
    }
  }

  const theme = new Map(sections.replace)
  if (sections.extend.size) theme.set('extend', sections.extend)
  const config = new Map([['content', content], ...settings])
  if (theme.size) config.set('theme', theme)
  if (plugins.length) config.set('plugins', plugins)

  const body = printJs(config, '', 0)
    // Tailwind 3 builds nothing without the paths of the files that use it.
    .replace('  content: [],', '  content: [], // add the paths of your templates')
  const comment = notes.length
    ? `\n\n/*\n  Not converted:\n${notes.map((note) => `  - ${note}`).join('\n')}\n*/`
    : ''
  return `/** @type {import('tailwindcss').Config} */\nmodule.exports = ${body}${comment}`
}
