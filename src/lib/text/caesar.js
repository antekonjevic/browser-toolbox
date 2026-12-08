// Caesar cipher: each letter A–Z moves `shift` places along the alphabet.
// Case is kept; everything else is left alone. ROT13 is a shift of 13.

const shiftLetters = (text, shift) =>
  text.replace(/[a-z]/gi, (letter) => {
    const base = letter <= 'Z' ? 65 : 97
    return String.fromCharCode(((((letter.charCodeAt(0) - base + shift) % 26) + 26) % 26) + base)
  })

export const caesarEncode = (text, shift) => shiftLetters(text, shift)
export const caesarDecode = (text, shift) => shiftLetters(text, -shift)
export const rot13 = (text) => shiftLetters(text, 13)

/** Every shift from 1 to 25, one per line, for when the shift is unknown. */
export const allShifts = (text) =>
  Array.from(
    { length: 25 },
    (_, i) => `${String(i + 1).padStart(2)}: ${caesarDecode(text, i + 1)}`,
  ).join('\n')
