// Arithmetic as people type it, worked out by a parser of its own: what is
// typed is read sign by sign and never run as code.
import { ToolError } from '#toolkit/tool-error.js'

const LONGEST_LINE = 1000
const DEEPEST = 60

const CONSTANTS = {
  pi: Math.PI,
  '\u{3c0}': Math.PI,
  e: Math.E,
  tau: 2 * Math.PI,
  phi: (1 + Math.sqrt(5)) / 2,
}

const whole = (value, name) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new ToolError(`${name} needs whole numbers from 0 up.`)
  }
  return value
}

function factorial(value) {
  whole(value, 'A factorial')
  if (value > 170) throw new ToolError('The factorial of a number above 170 is too large.')
  let product = 1
  for (let factor = 2; factor <= value; factor += 1) product *= factor
  return product
}

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b))
const lcm = (a, b) => (a === 0 || b === 0 ? 0 : Math.abs(a * b) / gcd(a, b))

/** The ways to choose `k` of `n`, multiplied up so that the numbers stay small. */
function choose(n, k) {
  whole(n, 'ncr')
  whole(k, 'ncr')
  if (k > n) return 0
  let ways = 1
  for (let step = 1; step <= Math.min(k, n - k); step += 1) ways = (ways * (n - step + 1)) / step
  return Math.round(ways)
}

// A sine of pi is not quite zero in binary; fifteen decimals put it right.
const settle = (value) => Math.round(value * 1e15) / 1e15

// Each function: the fewest and the most arguments, and what it does. The
// trigonometric ones get `toRadians` and `fromRadians` for the angle setting.
const FUNCTIONS = {
  sqrt: [1, 1, Math.sqrt],
  cbrt: [1, 1, Math.cbrt],
  root: [
    2,
    2,
    (value, degree) =>
      value < 0 && degree % 2 !== 0 ? -((-value) ** (1 / degree)) : value ** (1 / degree),
  ],
  abs: [1, 1, Math.abs],
  sign: [1, 1, Math.sign],
  round: [
    1,
    2,
    (value, places = 0) =>
      Math.round(value * 10 ** places + 1e-9 * Math.sign(value)) / 10 ** places,
  ],
  floor: [1, 1, Math.floor],
  ceil: [1, 1, Math.ceil],
  trunc: [1, 1, Math.trunc],
  exp: [1, 1, Math.exp],
  ln: [1, 1, Math.log],
  log: [
    1,
    2,
    (value, base) => (base === undefined ? Math.log10(value) : Math.log(value) / Math.log(base)),
  ],
  log10: [1, 1, Math.log10],
  log2: [1, 1, Math.log2],
  pow: [2, 2, (base, power) => base ** power],
  mod: [2, 2, (value, by) => modulo(value, by)],
  min: [1, Infinity, Math.min],
  max: [1, Infinity, Math.max],
  sum: [1, Infinity, (...values) => values.reduce((total, value) => total + value, 0)],
  avg: [
    1,
    Infinity,
    (...values) => values.reduce((total, value) => total + value, 0) / values.length,
  ],
  hypot: [1, Infinity, Math.hypot],
  gcd: [
    2,
    Infinity,
    (...values) => values.map((value) => whole(Math.abs(value), 'gcd')).reduce(gcd),
  ],
  lcm: [
    2,
    Infinity,
    (...values) => values.map((value) => whole(Math.abs(value), 'lcm')).reduce(lcm),
  ],
  fact: [1, 1, factorial],
  ncr: [2, 2, choose],
  npr: [2, 2, (n, k) => choose(n, k) * factorial(k)],
  deg: [1, 1, (value) => (value * 180) / Math.PI],
  rad: [1, 1, (value) => (value * Math.PI) / 180],
}
FUNCTIONS.mean = FUNCTIONS.avg

const TRIGONOMETRY = {
  sin: (value, angle) => settle(Math.sin(angle.in(value))),
  cos: (value, angle) => settle(Math.cos(angle.in(value))),
  // A quarter turn has no tangent: binary would give a huge number instead.
  tan: (value, angle) =>
    settle(Math.cos(angle.in(value))) === 0 ? NaN : settle(Math.tan(angle.in(value))),
  asin: (value, angle) => angle.out(Math.asin(value)),
  acos: (value, angle) => angle.out(Math.acos(value)),
  atan: (value, angle) => angle.out(Math.atan(value)),
  sinh: (value) => Math.sinh(value),
  cosh: (value) => Math.cosh(value),
  tanh: (value) => Math.tanh(value),
}

/** The remainder as mathematics has it, with the sign of the divisor: -7 mod 3 is 2. */
function modulo(value, by) {
  if (by === 0) throw new ToolError('Division by zero.')
  const rest = value % by
  return rest !== 0 && rest < 0 !== by < 0 ? rest + by : rest
}

const SIGNS = {
  '\u{d7}': '*',
  '\u{b7}': '*',
  '\u{22c5}': '*',
  '\u{f7}': '/',
  '\u{2212}': '-',
  '\u{2013}': '-',
}
const TOKEN =
  /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)|([a-z_\u{3c0}][a-z_0-9]*)|(\*\*|[-+*/^%!(),=\u{221a}]))/giuy

/** The numbers, names and signs of a line. */
function tokens(line) {
  const text = line.replace(/[\u{d7}\u{b7}\u{22c5}\u{f7}\u{2212}\u{2013}]/gu, (sign) => SIGNS[sign])
  const found = []
  TOKEN.lastIndex = 0
  let position = 0
  while (position < text.length) {
    TOKEN.lastIndex = position
    const part = TOKEN.exec(text)
    if (!part) {
      const rest = text.slice(position).trim()
      if (rest === '') break
      throw new ToolError(`\u{201c}${[...rest][0]}\u{201d} is not something this calculator knows.`)
    }
    if (part[1] !== undefined) found.push({ type: 'number', value: Number(part[1]) })
    else if (part[2] !== undefined) found.push({ type: 'name', value: part[2].toLowerCase() })
    else found.push({ type: part[3] === '**' ? '^' : part[3] })
    position = TOKEN.lastIndex
  }
  return found
}

/**
 * Works out one line. `variables` holds the names set on earlier lines and is
 * added to by `name = …`; `degrees` makes the trigonometric functions count in
 * degrees. Returns `{ value, name }` (`name` when the line sets one).
 */
export function evaluate(line, variables = new Map(), { degrees = false } = {}) {
  if (line.length > LONGEST_LINE) {
    throw new ToolError(`A line can be ${LONGEST_LINE} characters long at most.`)
  }
  const list = tokens(line)
  let at = 0
  let depth = 0
  const angle = degrees
    ? { in: (value) => (value * Math.PI) / 180, out: (value) => (value * 180) / Math.PI }
    : { in: (value) => value, out: (value) => value }

  const peek = () => list[at]
  const take = (type) => {
    if (list[at]?.type !== type) return false
    at += 1
    return true
  }
  const startsValue = (token) => token && ['number', 'name', '(', '\u{221a}'].includes(token.type)
  // After a percent sign: what makes it "the remainder of a division by".
  const startsOperand = (token) =>
    startsValue(token) && !(token.type === 'name' && ['of', 'mod'].includes(token.value))
  const deeper = () => {
    depth += 1
    if (depth > DEEPEST) throw new ToolError('Too many brackets and signs inside each other.')
  }
  const real = (value) => {
    if (Number.isNaN(value)) throw new ToolError('That has no result among the real numbers.')
    if (!Number.isFinite(value)) throw new ToolError('The result is too large.')
    return value
  }

  function call(name) {
    const values = []
    if (!take(')')) {
      do values.push(expression().value)
      while (take(','))
      if (!take(')')) throw new ToolError(`A closing bracket is missing after ${name}(.`)
    }
    if (TRIGONOMETRY[name]) {
      if (values.length !== 1) throw new ToolError(`${name}() takes one number.`)
      return real(TRIGONOMETRY[name](values[0], angle))
    }
    const [fewest, most, run] = FUNCTIONS[name]
    if (values.length < fewest || values.length > most) {
      const count =
        most === fewest ? fewest : `${fewest}${most === Infinity ? ' or more' : ` or ${most}`}`
      throw new ToolError(`${name}() takes ${count} number${count === 1 ? '' : 's'}.`)
    }
    return real(run(...values))
  }

  function primary() {
    const token = peek()
    at += 1
    if (token?.type === 'number') return token.value
    if (token?.type === '(') {
      deeper()
      const { value } = expression()
      depth -= 1
      if (!take(')')) throw new ToolError('A closing bracket is missing.')
      return value
    }
    if (token?.type === '\u{221a}') {
      deeper()
      const value = real(Math.sqrt(unary().value))
      depth -= 1
      return value
    }
    if (token?.type === 'name') {
      const name = token.value
      if (FUNCTIONS[name] || TRIGONOMETRY[name]) {
        if (!take('(')) throw new ToolError(`${name} is a function: write ${name}(\u{2026}).`)
        deeper()
        const value = call(name)
        depth -= 1
        return value
      }
      if (name in CONSTANTS) return CONSTANTS[name]
      if (variables.has(name)) return variables.get(name)
      throw new ToolError(`\u{201c}${name}\u{201d} is not a name this calculator knows.`)
    }
    at -= 1
    throw new ToolError(
      token
        ? `\u{201c}${token.type}\u{201d} is in a place where a number should be.`
        : 'The line stops where a number should be.',
    )
  }

  // Each step gives { value, percent }: `percent` marks a bare "10%", which
  // after a plus or a minus is taken of what stands before it.
  function postfix() {
    let value = primary()
    let percent = false
    for (;;) {
      if (take('!')) {
        value = factorial(value)
        percent = false
      } else if (peek()?.type === '%' && !startsOperand(list[at + 1])) {
        at += 1
        value /= 100
        percent = true
      } else return { value, percent }
    }
  }

  function power() {
    const base = postfix()
    if (!take('^')) return base
    deeper()
    const value = real(base.value ** unary().value)
    depth -= 1
    return { value, percent: false }
  }

  function unary() {
    if (take('-')) {
      deeper()
      const { value } = unary()
      depth -= 1
      return { value: -value, percent: false }
    }
    if (take('+')) {
      deeper()
      const result = unary()
      depth -= 1
      return result
    }
    return power()
  }

  function product() {
    let left = unary()
    for (;;) {
      const token = peek()
      const word = token?.type === 'name' ? token.value : null
      if (take('*') || word === 'of') {
        if (word) at += 1
        left = { value: left.value * unary().value, percent: false }
      } else if (take('/')) {
        const by = unary().value
        if (by === 0) throw new ToolError('Division by zero.')
        left = { value: left.value / by, percent: false }
      } else if (token?.type === '%' || word === 'mod') {
        at += 1
        left = { value: modulo(left.value, unary().value), percent: false }
      } else if (startsValue(token) && token.type !== 'number') {
        // 2pi, 3(4 + 1), (1 + 2)(3 + 4): a product without its sign.
        left = { value: left.value * unary().value, percent: false }
      } else return left
    }
  }

  function expression() {
    let left = product()
    for (;;) {
      const sign = take('+') ? 1 : take('-') ? -1 : 0
      if (sign === 0) return left
      const right = product()
      // 200 + 10% is 220, as on a pocket calculator.
      const amount = right.percent ? left.value * right.value : right.value
      left = { value: left.value + sign * amount, percent: false }
    }
  }

  let name = null
  if (list[0]?.type === 'name' && list[1]?.type === '=') {
    name = list[0].value
    if (
      name in CONSTANTS ||
      FUNCTIONS[name] ||
      TRIGONOMETRY[name] ||
      name === 'of' ||
      name === 'mod'
    ) {
      throw new ToolError(`\u{201c}${name}\u{201d} has a meaning already and cannot be set.`)
    }
    at = 2
  }
  const value = real(expression().value)
  if (at < list.length) {
    const left = list[at]
    throw new ToolError(
      left.type === ')'
        ? 'A closing bracket has no opening one.'
        : `\u{201c}${left.value ?? left.type}\u{201d} is in a place where a sign should be.`,
    )
  }
  if (name) variables.set(name, value)
  return { value, name }
}

/**
 * A result as text: twelve digits, which hides the noise of binary arithmetic
 * (0.1 + 0.2 is 0.3); whole numbers are kept whole. With `separators`, commas
 * between thousands.
 */
export function formatValue(value, { separators = false } = {}) {
  const limit = 2 ** 53
  const exact = Number.isInteger(value) && Math.abs(value) <= limit
  const tidy = exact ? value : Number(value.toPrecision(12))
  // Past 2^53 not every whole number exists, so the digits would promise too much.
  if (Math.abs(tidy) > limit) return tidy.toExponential()
  const text = String(tidy === 0 ? 0 : tidy)
  if (!separators || text.includes('e')) return text
  const [integer, fraction] = text.split('.')
  return integer.replace(/\B(?=(\d{3})+$)/g, ',') + (fraction ? `.${fraction}` : '')
}

/**
 * Works out a text line by line. Lines share their names, and `ans` is the
 * result of the line before. Empty lines and comments (# or //) stay as they
 * are. Returns the lines of the answer: "2 + 2 = 4", or with `bare` only "4".
 */
export function evaluateLines(text, { degrees = false, bare = false, separators = false } = {}) {
  const variables = new Map()
  const lines = text.split(/\r\n|\r|\n/)
  return lines.map((line, index) => {
    const trimmed = line.trim()
    if (trimmed === '' || /^(#|\/\/)/.test(trimmed)) return trimmed
    try {
      const { value, name } = evaluate(trimmed, variables, { degrees })
      variables.set('ans', value)
      const result = formatValue(value, { separators })
      if (bare) return result
      // "x = 3" says it all; "x = 1 + 2" gets its result.
      const said = name && trimmed.slice(trimmed.indexOf('=') + 1).trim() === formatValue(value)
      return said ? trimmed : `${trimmed} = ${result}`
    } catch (error) {
      if (lines.length > 1) error.message = `Line ${index + 1}: ${error.message}`
      throw error
    }
  })
}
