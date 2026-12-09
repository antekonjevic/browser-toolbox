// Characters of other alphabets that look like Latin letters, as used to
// spoof names and addresses ("аpple" with a Cyrillic а).

// [code point, the Latin letter it looks like], by script.
const LOOK_ALIKES = {
  Cyrillic: [
    [0x430, 'a'],
    [0x435, 'e'],
    [0x43e, 'o'],
    [0x440, 'p'],
    [0x441, 'c'],
    [0x445, 'x'],
    [0x443, 'y'],
    [0x456, 'i'],
    [0x458, 'j'],
    [0x455, 's'],
    [0x4bb, 'h'],
    [0x501, 'd'],
    [0x4cf, 'l'],
    [0x51b, 'q'],
    [0x51d, 'w'],
    [0x410, 'A'],
    [0x412, 'B'],
    [0x415, 'E'],
    [0x41a, 'K'],
    [0x41c, 'M'],
    [0x41d, 'H'],
    [0x41e, 'O'],
    [0x420, 'P'],
    [0x421, 'C'],
    [0x422, 'T'],
    [0x425, 'X'],
    [0x423, 'Y'],
    [0x406, 'I'],
    [0x408, 'J'],
    [0x405, 'S'],
    [0x51a, 'Q'],
    [0x51c, 'W'],
    [0x4c0, 'I'],
  ],
  Greek: [
    [0x3bf, 'o'],
    [0x3b1, 'a'],
    [0x3bd, 'v'],
    [0x3c1, 'p'],
    [0x3b9, 'i'],
    [0x3ba, 'k'],
    [0x3c5, 'u'],
    [0x3c7, 'x'],
    [0x3f2, 'c'],
    [0x3f3, 'j'],
    [0x391, 'A'],
    [0x392, 'B'],
    [0x395, 'E'],
    [0x396, 'Z'],
    [0x397, 'H'],
    [0x399, 'I'],
    [0x39a, 'K'],
    [0x39c, 'M'],
    [0x39d, 'N'],
    [0x39f, 'O'],
    [0x3a1, 'P'],
    [0x3a4, 'T'],
    [0x3a5, 'Y'],
    [0x3a7, 'X'],
  ],
  Armenian: [
    [0x585, 'o'],
    [0x57d, 'u'],
    [0x570, 'h'],
    [0x578, 'n'],
  ],
}

const SCRIPTS = {
  Cyrillic: /\p{Script=Cyrillic}/u,
  Greek: /\p{Script=Greek}/u,
  Armenian: /\p{Script=Armenian}/u,
}

const BY_CHAR = new Map()
for (const [script, pairs] of Object.entries(LOOK_ALIKES)) {
  for (const [code, latin] of pairs) BY_CHAR.set(String.fromCodePoint(code), { script, latin })
}

/**
 * Full-width forms (Ａ) and mathematical letters (𝐀): other shapes of the
 * Latin letters and digits, which never belong in a name or an address.
 */
function otherForm(char) {
  const code = char.codePointAt(0)
  const script =
    code >= 0xff01 && code <= 0xff5e
      ? 'Full-width'
      : code >= 0x1d400 && code <= 0x1d7ff
        ? 'Mathematical'
        : undefined
  const latin = script && char.normalize('NFKC')
  return latin && /^[A-Za-z0-9]$/.test(latin) ? { script, latin } : undefined
}

const WORD = /[\p{L}\p{M}\p{N}]+/gu

/**
 * Look-alike characters in a text: [{ from, to, char, script, latin }] in
 * reading order. A character counts when its word mixes it with Latin
 * letters, or when a word is made of look-alikes only and the text holds no
 * other letters of that alphabet, so that Russian or Greek writing is left
 * alone. Full-width and mathematical forms always count.
 */
export function findHomoglyphs(text) {
  // Alphabets the text really uses: it has letters of them that look like nothing Latin.
  const native = new Set()
  for (const char of text) {
    if (BY_CHAR.has(char)) continue
    for (const [script, pattern] of Object.entries(SCRIPTS)) {
      if (pattern.test(char)) native.add(script)
    }
  }
  const found = []
  for (const match of text.matchAll(WORD)) {
    const chars = Array.from(match[0])
    const latin = chars.some((char) => /[A-Za-z]/.test(char))
    const onlyLookAlikes = chars.every((char) => BY_CHAR.has(char) || /[\p{M}\p{N}]/u.test(char))
    let at = match.index
    for (const char of chars) {
      const alike = BY_CHAR.get(char)
      const hit =
        alike && (latin || (onlyLookAlikes && !native.has(alike.script))) ? alike : otherForm(char)
      if (hit) found.push({ from: at, to: at + char.length, char, ...hit })
      at += char.length
    }
  }
  return found
}
