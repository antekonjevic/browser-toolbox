// Finding what should not be shared in a text (contact details, account
// numbers, addresses of machines, keys and passwords) by the way it is written.
import { ibanChecks, luhnValid } from '#lib/money/account-numbers.js'
import { isIpv6, parseIpv4 } from '#lib/net/ip.js'

const digitsOf = (text) => text.replace(/\D/g, '')

/** One match as a place in the text; `group` is the part of the pattern to cover (all of it by default). */
const span = (match, group = 0) => {
  const [start, end] = match.indices[group]
  return { start, end }
}

/** A rule made of a pattern alone: every match counts, or every match that `accept` lets through. */
const pattern = (source, accept, group) => (text) => {
  const found = []
  for (const match of text.matchAll(new RegExp(source.source, `${source.flags}gd`))) {
    if (!accept || accept(match)) found.push(span(match, group))
  }
  return found
}

// A date, with or without an hour after it, is written like a phone number: 01/02/2026 10
const DATE = /^(\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[-./]\d{1,2}[-./]\d{2,4})(\s+\d{1,2})?$/

// The ways a phone number is written that little else is written in.
const PHONE_SHAPES = [
  // Any number right after a word that says what it is: Tel. 5550132, mobile: 91 555 0132, phone number 612 345 678
  /(?<=\b(?:phone|tel|telephone|mobile|cell|fax|whatsapp)(?:[ \t](?:number|no|nr))?[ \t.:#-]{1,4})\d(?:[ \t./()-]{0,2}\d)+/,
  // With the code of the country: +385 91 555 0132, +1 (415) 555-0132, +4915112345678
  /\+\d{1,3}(?:[ \t.-]?(?:\(\d+\)|\d+))+/,
  // With the code of the area in brackets: (555) 123-4567
  /\(\d{2,5}\)[ \t]?\d{2,4}(?:[ \t.-]\d{2,4})+/,
  // With the 0 that numbers inside a country start with, in groups: 020 7946 0958, 06.12.34.56.78, 030/1234567
  /(?<national>0\d{1,4}(?:[ \t./-]\d{2,8})+)/,
  // The North American way: 555-123-4567, 1-800-555-0199, 555.123.4567, and 555-0132 alone
  /(?:1[ .-])?\d{3}[ .-]\d{3}[ .-]\d{4}/,
  /\d{3}-\d{4}/,
]
// Not a part of a longer number or word, and not one of a row of numbers.
const PHONE = new RegExp(
  `(?<![\\p{L}\\p{N}+.\\-/]|\\d[ \\t])(?:${PHONE_SHAPES.map((shape) => shape.source).join('|')})(?![\\p{L}\\p{N}]|[.\\-/]\\d)`,
  'dgiu',
)

/**
 * Phone numbers written the way people write them: with a + in front, with
 * brackets, with a 0 in front and in groups, with dashes, or after a word
 * such as phone or tel. Other runs of digits are left alone, because an order
 * number, a list of numbers or a sum looks the same.
 */
function phones(text) {
  const found = []
  for (const match of text.matchAll(PHONE)) {
    const [number] = match
    const count = digitsOf(number).length
    // With its 0 a number has nine digits or more; bytes written 01 02 03 04 have fewer.
    if (count < (match.groups.national ? 9 : 7) || count > 15) continue
    if (DATE.test(number)) continue
    found.push(span(match))
  }
  return found
}

/** IBANs, in one piece or in groups of four, with check digits that are right. */
function ibans(text) {
  const found = []
  const candidate =
    /(?<![A-Za-z0-9])[A-Z]{2}\d{2}(?:[A-Z0-9]{11,30}|(?: [A-Z0-9]{4}){2,7}(?: [A-Z0-9]{1,3})?)(?![A-Za-z0-9])/dg
  for (const match of text.matchAll(candidate)) {
    // A word in capitals after the number may have been taken for its last group.
    let written = match[0]
    while (written.length >= 15 && !ibanChecks(written.replaceAll(' ', ''))) {
      written = written.slice(0, Math.max(written.lastIndexOf(' '), 0))
    }
    if (written.length >= 15) found.push({ start: match.index, end: match.index + written.length })
  }
  return found
}

// Names under which a secret is kept: password = ..., "api_key": "...", TOKEN: ...
const SECRET_NAME =
  /(?:pass(?:word|wd|phrase)|pwd|secret|token(?!s)|api[_-]?key|access[_-]?key|private[_-]?key|credentials?)[\w.-]{0,40}["']?\s{0,3}(?:=>|[:=](?!=))\s{0,3}(?:"(?<double>[^"\n]+)"|'(?<single>[^'\n]+)'|(?<bare>[^\s"',;]+))/i

// What stands after a name in a program and is no secret itself: a call, a
// bracket, a value still to be filled in, a word of the language.
const CODE =
  /^(?:[\w$.]+\(|[({[<`]|\$[{(]|(?:null|undefined|true|false|none|nil|new|await|this|self)$)/i

/**
 * What stands after such a name. A count of tokens is no secret: a short
 * number after "token" stays, and so does what a program would write there.
 */
function namedSecrets(text) {
  const found = []
  for (const match of text.matchAll(new RegExp(SECRET_NAME.source, 'dgi'))) {
    const group = ['double', 'single', 'bare'].find((name) => match.groups[name] !== undefined)
    const value = match.groups[group]
    if (/^token/i.test(match[0]) && /^\d{1,7}$/.test(value)) continue
    if (group === 'bare' && CODE.test(value)) continue
    const [start, end] = match.indices.groups[group]
    found.push({ start, end })
  }
  return found
}

/**
 * The rules, most certain first: where two of them find the same stretch of
 * text, the earlier one keeps it. Each has the group it is switched on with,
 * the word that replaces what it finds, and a function that finds it.
 */
export const RULES = [
  {
    kind: 'PRIVATE_KEY',
    group: 'secrets',
    // Up to the END line, or to the end of the text when that line is missing.
    find: pattern(
      /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[^]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|$(?![^]))/,
    ),
  },
  {
    kind: 'CREDENTIALS',
    group: 'secrets',
    // The name and password in an address: scheme://name:password@host
    find: pattern(/(?<=\b[a-z][a-z0-9+.-]{1,20}:\/\/)[^\s/:@]+:[^\s/@]+(?=@)/i),
  },
  {
    kind: 'TOKEN',
    group: 'secrets',
    // A JSON Web Token: three parts of base64url, the first two starting with {"
    find: pattern(/(?<![\w-])eyJ[\w-]{5,}\.eyJ[\w-]{5,}\.[\w-]*/),
  },
  {
    kind: 'TOKEN',
    group: 'secrets',
    // What follows Bearer or Basic in an Authorization header, unless it is a
    // word: "Basic authentication" has no token in it.
    find: pattern(
      /(?<=\b(?:Bearer|Basic)[ \t]{1,3})[A-Za-z0-9][\w.~+/=-]{7,}/i,
      ([token]) => !/^[A-Z]*[a-z]*(?:-[A-Za-z]+)*$/.test(token),
    ),
  },
  {
    kind: 'API_KEY',
    group: 'secrets',
    // Keys that start with a prefix their issuer has used for years: AWS access
    // key ids, GitHub and Slack tokens, Stripe and Google keys, and sk-... keys.
    find: pattern(
      /(?<![\w-])(?:(?:AKIA|ASIA)[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_\w{22,}|xox[abprs]-[A-Za-z0-9-]{10,}|[sr]k_(?:live|test)_[A-Za-z0-9]{16,}|AIza[\w-]{35}|sk-[\w-]{20,})(?![\w-])/,
    ),
  },
  { kind: 'SECRET', group: 'secrets', find: namedSecrets },
  {
    kind: 'EMAIL',
    group: 'contact',
    find: pattern(
      /(?<![\w.%+-])[A-Za-z0-9_%+-][\w.%+-]{0,63}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63})*\.[A-Za-z]{2,24}(?![A-Za-z0-9-])/,
    ),
  },
  {
    kind: 'CARD_NUMBER',
    group: 'numbers',
    // 13 to 19 digits, in one piece or in groups after a first group of four,
    // that start as a card of a large network does (2 to 6) and pass the check
    // every card number passes.
    find: pattern(
      /(?<![\d.+-])[2-6](?:\d{12,18}|\d{3}(?:[ -]\d{2,6}){2,4})(?![ -]?\d)/,
      ([number]) => {
        const digits = digitsOf(number)
        return digits.length >= 13 && digits.length <= 19 && luhnValid(digits)
      },
    ),
  },
  { kind: 'IBAN', group: 'numbers', find: ibans },
  {
    kind: 'SSN',
    group: 'numbers',
    // A United States social security number, without the numbers that are never given out.
    find: pattern(/(?<![\d-])(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?![\d-])/),
  },
  {
    kind: 'MAC_ADDRESS',
    group: 'network',
    find: pattern(/(?<![\w:-])[0-9A-Fa-f]{2}([:-])[0-9A-Fa-f]{2}(?:\1[0-9A-Fa-f]{2}){4}(?![\w:-])/),
  },
  {
    kind: 'IP_ADDRESS',
    group: 'network',
    // IPv6: hexadecimal digits around colons that the address rules accept.
    // The full stop of a sentence after one is not a part of it.
    find: pattern(
      /(?<![\w:.])(?=[0-9A-Fa-f:.]{0,45}[0-9A-Fa-f])[0-9A-Fa-f:.]{0,45}:(?:[0-9A-Fa-f:.]{0,45}[0-9A-Fa-f:])?(?![\w:])/,
      ([address]) => isIpv6(address),
    ),
  },
  {
    kind: 'IP_ADDRESS',
    group: 'network',
    find: pattern(
      /(?<![\w.])\d{1,3}(?:\.\d{1,3}){3}(?![\w]|\.\d)/,
      ([address]) => parseIpv4(address) !== null,
    ),
  },
  { kind: 'PHONE', group: 'contact', find: phones },
]

export const GROUPS = ['contact', 'numbers', 'network', 'secrets']

/**
 * Everything in a text that the rules of the given groups find: [{ start,
 * end, kind }] in the order of the text, none overlapping another.
 */
export function findSensitive(text, groups = GROUPS) {
  const taken = new Uint8Array(text.length)
  const found = []
  for (const rule of RULES) {
    if (!groups.includes(rule.group)) continue
    for (const { start, end } of rule.find(text)) {
      if (taken.subarray(start, end).includes(1)) continue
      taken.fill(1, start, end)
      found.push({ start, end, kind: rule.kind })
    }
  }
  return found.sort((a, b) => a.start - b.start)
}

export const BLOCKS = '\u{2588}'.repeat(8)

/**
 * The text with everything the rules find replaced. `style` is 'label'
 * ([EMAIL]), 'numbered' ([EMAIL_1], with the same number for the same value,
 * so that it can still be followed through the text) or 'blocks' (eight
 * black blocks, whatever the length of what they cover).
 */
export function redactText(text, { groups = GROUPS, style = 'numbered' } = {}) {
  const numbers = new Map()
  let result = ''
  let at = 0
  for (const { start, end, kind } of findSensitive(text, groups)) {
    let replacement = BLOCKS
    if (style === 'label') replacement = `[${kind}]`
    if (style === 'numbered') {
      const key = `${kind} ${text.slice(start, end)}`
      if (!numbers.has(key)) {
        const used = [...numbers.keys()].filter((one) => one.startsWith(`${kind} `)).length
        numbers.set(key, used + 1)
      }
      replacement = `[${kind}_${numbers.get(key)}]`
    }
    result += text.slice(at, start) + replacement
    at = end
  }
  return result + text.slice(at)
}
