// CSS as SCSS with nested selectors. Rules are nested only into the block
// that was written last, so the compiled CSS has the same rules in the same
// order, and the cascade cannot change.
import { cssTree } from './css.js'

/**
 * A selector as the steps of a nesting path: ".a > .b:hover" is ".a", then
 * "> .b", then "&:hover". Null when it cannot be split safely: a selector
 * that already uses & or has unbalanced brackets.
 */
export function selectorSteps(selector) {
  const steps = []
  let combinator = ''
  let current = ''
  let depth = 0
  let quote = ''
  let compoundStart = true
  const end = () => {
    if (current === '') return
    const first = compoundStart
    compoundStart = false
    if (steps.length === 0) steps.push(current)
    else if (first) steps.push(combinator.trim() ? `${combinator.trim()} ${current}` : current)
    else steps.push(`&${current}`)
    current = ''
  }
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i]
    if (quote) {
      current += char
      if (char === '\\') current += selector[++i] ?? ''
      else if (char === quote) quote = ''
    } else if (char === '\\') current += char + (selector[++i] ?? '')
    else if (char === '"' || char === "'") {
      quote = char
      current += char
    } else if (depth > 0) {
      if (char === '(' || char === '[') depth++
      if (char === ')' || char === ']') depth--
      current += char
    } else if (char === '&') return null
    else if (char === '(' || char === '[') {
      // An attribute selector starts a new simple selector; "(" continues one.
      if (char === '[') end()
      depth++
      current += char
    } else if (char === ')' || char === ']') return null
    else if (/[\s>+~]/.test(char)) {
      end()
      if (!compoundStart) combinator = ''
      compoundStart = true
      combinator += char
    } else if (char === '.' || char === '#') {
      end()
      current += char
    } else if (char === ':') {
      // "::before" is one simple selector, not two.
      if (!/^:+$/.test(current)) end()
      current += char
    } else current += char
  }
  end()
  return depth === 0 && !quote && steps.length > 0 ? steps : null
}

/** Two steps as one selector: ".a" and "&:hover" make ".a:hover". */
export const joinSteps = (parent, child) =>
  child.startsWith('&') ? parent + child.slice(1) : `${parent} ${child}`

/** Turns a list of tree items into SCSS nodes, nesting consecutive rules. */
function nest(items) {
  const out = []
  // The blocks still open for nesting: out's last block, its last block, …
  let path = []
  for (const item of items) {
    const steps =
      item.type === 'rule' && !item.atRule && item.selectors.length === 1
        ? selectorSteps(item.selectors[0])
        : null
    if (!steps) {
      path = []
      if (item.type !== 'rule') out.push(item)
      else {
        out.push({
          type: 'block',
          heads: item.atRule ? [item.head] : item.selectors,
          children: nest(item.children),
        })
      }
      continue
    }
    let shared = 0
    while (shared < path.length && shared < steps.length && path[shared].step === steps[shared]) {
      shared++
    }
    // Declarations cannot follow nested rules in a block without moving
    // ahead of them, so a block that has rules gets a sibling instead.
    if (shared === steps.length && path[shared - 1].children.some((c) => c.type === 'block')) {
      shared--
    }
    path = path.slice(0, shared)
    for (const step of steps.slice(shared)) {
      const block = { type: 'block', step, heads: [step], children: [] }
      ;(path.at(-1)?.children ?? out).push(block)
      path.push(block)
    }
    path.at(-1).children.push(...nest(item.children))
  }
  return out
}

/** Joins a block with its only child when it holds nothing else. */
function collapse(nodes) {
  return nodes.map((node) => {
    if (node.type !== 'block') return node
    let block = { ...node, children: collapse(node.children) }
    while (block.step && block.children.length === 1 && block.children[0].step) {
      const [child] = block.children
      const step = joinSteps(block.step, child.step)
      block = { ...child, step, heads: [step] }
    }
    return block
  })
}

export function cssToScss(text, unit = '  ') {
  const write = (nodes, depth) => {
    const indent = unit.repeat(depth)
    const blocks = nodes.map((node) => {
      if (node.type === 'comment') return { text: indent + node.value }
      if (node.type === 'statement') return { text: `${indent}${node.text};` }
      if (node.type === 'declaration') {
        return { text: `${indent}${node.property}: ${node.value};` }
      }
      const body = write(node.children, depth + 1)
      return {
        text: `${indent}${node.heads.join(`,\n${indent}`)} {${body ? `\n${body}\n${indent}` : ''}}`,
        rule: true,
      }
    })
    // A blank line before and after each block, as the CSS formatter does.
    return blocks
      .map((block, i) =>
        i > 0 && (block.rule || blocks[i - 1].rule) ? `\n${block.text}` : block.text,
      )
      .join('\n')
  }
  return write(collapse(nest(cssTree(text))), 0)
}
