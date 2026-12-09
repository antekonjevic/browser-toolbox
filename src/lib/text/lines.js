// Text as lines: what the line tools share.

/** The lines of a text, whatever line ending it uses. */
export const splitLines = (text) => text.split(/\r\n|\r|\n/)

/** The text with every line changed by `change(line, index)`. */
export const mapLines = (text, change) => splitLines(text).map(change).join('\n')

/**
 * Runs `change` on every line that has text (trimmed) and keeps blank lines.
 * An error names the line when there is more than one.
 */
export function eachLine(input, change) {
  const lines = splitLines(input)
  return lines
    .map((line, i) => {
      if (line.trim() === '') return ''
      try {
        return change(line.trim())
      } catch (error) {
        if (lines.length > 1) error.message = `Line ${i + 1}: ${error.message}`
        throw error
      }
    })
    .join('\n')
}

/** The characters of a text as a reader counts them: an emoji with a skin tone is one. */
export function graphemes(text) {
  return Array.from(new Intl.Segmenter().segment(text), (part) => part.segment)
}

/** Switches shared by tools that work on a list of lines. */
export const SKIP_EMPTY_FIELD = {
  id: 'skipEmpty',
  type: 'switch',
  label: 'Leave empty lines as they are',
  default: true,
}
