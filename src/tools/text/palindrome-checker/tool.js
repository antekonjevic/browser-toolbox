import { removeAccents } from '#lib/text/accents.js'
import { graphemes, splitLines } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Words or phrases, one per line'
export const outputLabel = 'Result'

export const options = [
  {
    id: 'strict',
    type: 'switch',
    label: 'Strict: spaces, punctuation, capitals and accents count too',
    default: false,
  },
]

/** What is compared: every character, or only letters and digits without accents or capitals. */
function compared(text, strict) {
  if (strict) return graphemes(text)
  return Array.from(removeAccents(text).toLowerCase()).filter((char) => /[\p{L}\p{N}]/u.test(char))
}

/** True, false, or undefined for a text with nothing to compare. */
export function isPalindrome(text, strict = false) {
  const chars = compared(text, strict)
  if (chars.length === 0) return undefined
  for (let i = 0, j = chars.length - 1; i < j; i++, j--) {
    if (chars[i] !== chars[j]) return false
  }
  return true
}

export function run(input, { strict }) {
  const verdicts = []
  for (const line of splitLines(input)) {
    const text = line.trim()
    const verdict = isPalindrome(text, strict)
    if (verdict === undefined) continue
    verdicts.push(`${verdict ? 'Palindrome' : 'Not a palindrome'}: ${text}`)
  }
  if (verdicts.length === 0) throw new ToolError('Enter a word or phrase with letters or digits.')
  return verdicts.join('\n')
}

export const examples = [
  {
    input:
      'A man, a plan, a canal: Panama\nracecar\nHello\n\n12321\nÉsope reste ici et se repose\n!!!',
    output:
      'Palindrome: A man, a plan, a canal: Panama\nPalindrome: racecar\nNot a palindrome: Hello\nPalindrome: 12321\nPalindrome: Ésope reste ici et se repose',
  },
  {
    input: 'Racecar\nracecar\nnever odd or even',
    options: { strict: true },
    output: 'Not a palindrome: Racecar\nPalindrome: racecar\nNot a palindrome: never odd or even',
  },
]

export const invalid = ['?!', '']
