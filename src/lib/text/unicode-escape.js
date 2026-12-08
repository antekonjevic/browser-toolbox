// Unicode escape sequences as written in programming languages.

const hex = (n, width) => n.toString(16).toUpperCase().padStart(width, '0')

// One code point in each style.
const STYLES = {
  // JavaScript and JSON: \uXXXX, with characters beyond U+FFFF as a surrogate pair.
  js: (p) =>
    p > 0xffff
      ? String.fromCodePoint(p)
          .split('')
          .map((unit) => `\\u${hex(unit.charCodeAt(0), 4)}`)
          .join('')
      : `\\u${hex(p, 4)}`,
  // Modern JavaScript, Rust, Swift: \u{X}.
  braces: (p) => `\\u{${hex(p, 1)}}`,
  // Python, C, Java (for \U): \uXXXX, or \UXXXXXXXX beyond U+FFFF.
  python: (p) => (p > 0xffff ? `\\U${hex(p, 8)}` : `\\u${hex(p, 4)}`),
  // CSS: \XXXXXX, six digits so that no space is needed after it.
  css: (p) => `\\${hex(p, 6)}`,
  // Unicode notation: U+XXXX, separated by spaces.
  codepoint: (p) => `U+${hex(p, 4)}`,
}

/** Escapes characters beyond ASCII (or every character, with `all`) in the given style. */
export function escapeUnicode(text, { style = 'js', all = false } = {}) {
  if (style === 'codepoint') {
    return Array.from(text, (char) => STYLES.codepoint(char.codePointAt(0))).join(' ')
  }
  return Array.from(text, (char) => {
    const point = char.codePointAt(0)
    return all || point > 0x7e || point < 0x20 ? STYLES[style](point) : char
  }).join('')
}

/**
 * Turns \uXXXX (including surrogate pairs), \u{X}, \UXXXXXXXX, \xXX and U+XXXX
 * back into characters. Anything else, such as \n, is left as it is.
 */
export function unescapeUnicode(text) {
  return text.replace(
    // The prefixes are case-sensitive: \U takes eight digits, \u four.
    /\\u\{([\dA-Fa-f]{1,6})\}|\\u([\dA-Fa-f]{4})|\\U([\dA-Fa-f]{8})|\\x([\dA-Fa-f]{2})|U\+([\dA-Fa-f]{4,6})/g,
    (match, braces, four, eight, two, plus) => {
      const point = parseInt(braces ?? four ?? eight ?? two ?? plus, 16)
      if (point > 0x10ffff) return match
      // Surrogate halves are joined by the string itself once both are in place.
      return four ? String.fromCharCode(point) : String.fromCodePoint(point)
    },
  )
}
