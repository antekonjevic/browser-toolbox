import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { MOST_TEXT, chunkParts, chunkText } from './chunking.js'

const TEXT =
  'Retrieval starts with chunks. A long document is cut into pieces small enough to search.\n\n' +
  'Each piece is stored with its place in the document. When a question comes in, the pieces closest to it are looked up.\n\n' +
  'Overlap repeats the end of one chunk at the start of the next.'

const cut = (text, method, size, overlap = 0, unit = 'characters') =>
  chunkText(text, { method, unit, size, overlap })
const texts = (text, ...settings) =>
  cut(text, ...settings).map(({ start, end }) => text.slice(start, end))

describe('chunkText', () => {
  it('cuts anywhere at a fixed size, never counting white space at the ends', () => {
    expect(texts('abcdefghij', 'fixed', 4)).toEqual(['abcd', 'efgh', 'ij'])
    expect(cut('abcdefghij', 'fixed', 4)).toEqual([
      { start: 0, end: 4, size: 4 },
      { start: 4, end: 8, size: 4 },
      { start: 8, end: 10, size: 2 },
    ])
    // The space inside a chunk counts, the ones around it do not.
    expect(texts('ab cd  ef', 'fixed', 5)).toEqual(['ab cd', 'ef'])
    expect(texts('  hi  there  ', 'fixed', 4)).toEqual(['hi', 'ther', 'e'])
  })

  it('starts each chunk with the end of the one before', () => {
    expect(texts('abcdefghij', 'fixed', 4, 1)).toEqual(['abcd', 'defg', 'ghij'])
    expect(texts('abcdefghij', 'fixed', 4, 3)).toEqual([
      'abcd',
      'bcde',
      'cdef',
      'defg',
      'efgh',
      'fghi',
      'ghij',
    ])
    expect(texts('one two three four five', 'words', 2, 1, 'words')).toEqual([
      'one two',
      'two three',
      'three four',
      'four five',
    ])
  })

  it('keeps words whole, and cuts a word that is too long on its own', () => {
    expect(texts('The quick brown fox jumps', 'words', 10)).toEqual([
      'The quick',
      'brown fox',
      'jumps',
    ])
    expect(texts('an extraordinarily long word', 'words', 8)).toEqual([
      'an',
      'extraord',
      'inarily',
      'long',
      'word',
    ])
  })

  it('keeps sentences whole while they fit', () => {
    expect(texts(TEXT, 'sentences', 120)).toEqual([
      'Retrieval starts with chunks. A long document is cut into pieces small enough to search.',
      'Each piece is stored with its place in the document. When a question comes in, the pieces closest to it are looked up.',
      'Overlap repeats the end of one chunk at the start of the next.',
    ])
    // The last sentence of a chunk opens the next one, when it fits in the overlap.
    expect(texts(TEXT, 'sentences', 130, 60).slice(0, 3)).toEqual([
      'Retrieval starts with chunks. A long document is cut into pieces small enough to search.',
      'A long document is cut into pieces small enough to search.\n\nEach piece is stored with its place in the document.',
      'Each piece is stored with its place in the document. When a question comes in, the pieces closest to it are looked up.',
    ])
    // It is left behind when the next sentence would not fit beside it.
    expect(texts(TEXT, 'sentences', 100, 60).slice(0, 3)).toEqual([
      'Retrieval starts with chunks. A long document is cut into pieces small enough to search.',
      'Each piece is stored with its place in the document.',
      'When a question comes in, the pieces closest to it are looked up.',
    ])
    // A sentence longer than a chunk is cut between its words.
    expect(texts('One two three four. Five.', 'sentences', 9)).toEqual([
      'One two',
      'three',
      'four.',
      'Five.',
    ])
  })

  it('cuts at paragraphs first, then lines, sentences and words', () => {
    expect(texts(TEXT, 'paragraphs', 250)).toEqual([
      TEXT.slice(0, TEXT.indexOf('\n\nOverlap')),
      'Overlap repeats the end of one chunk at the start of the next.',
    ])
    // A paragraph that is too long is cut inside, and what is cut from it stays apart from the next.
    expect(
      texts('Short one.\n\nA longer paragraph. It has two sentences.\n\nEnd.', 'paragraphs', 24),
    ).toEqual(['Short one.', 'A longer paragraph.', 'It has two sentences.', 'End.'])
    expect(texts('title\nfirst line here\nsecond\n\nnext', 'paragraphs', 16)).toEqual([
      'title',
      'first line here',
      'second',
      'next',
    ])
    expect(texts('a\n \nb\n\n\n\nc', 'paragraphs', 1)).toEqual(['a', 'b', 'c'])
  })

  it('measures in words when asked to', () => {
    expect(cut('one two  three\nfour five', 'fixed', 2, 0, 'words')).toEqual([
      { start: 0, end: 7, size: 2 },
      { start: 9, end: 19, size: 2 },
      { start: 20, end: 24, size: 1 },
    ])
    expect(texts(TEXT, 'sentences', 12, 0, 'words').slice(0, 3)).toEqual([
      'Retrieval starts with chunks.',
      'A long document is cut into pieces small enough to search.',
      'Each piece is stored with its place in the document.',
    ])
    expect(texts('one two three four', 'paragraphs', 3, 0, 'words')).toEqual([
      'one two three',
      'four',
    ])
  })

  it('counts a character outside the basic plane once and never cuts it in two', () => {
    const text = '\u{1f600}\u{1f601}\u{1f602}\u{1f603}\u{1f604}'
    expect(cut(text, 'fixed', 2)).toEqual([
      { start: 0, end: 4, size: 2 },
      { start: 4, end: 8, size: 2 },
      { start: 8, end: 10, size: 1 },
    ])
    expect(texts('a\u{1f600}b', 'fixed', 1)).toEqual(['a', '\u{1f600}', 'b'])
  })

  it('gives nothing for a text without anything in it', () => {
    expect(cut('', 'fixed', 5)).toEqual([])
    expect(cut(' \n\t ', 'paragraphs', 5)).toEqual([])
  })

  it('covers every character that is not white space', () => {
    for (const method of ['fixed', 'words', 'sentences', 'paragraphs']) {
      for (const [size, overlap] of [
        [7, 0],
        [40, 15],
        [200, 60],
      ]) {
        const chunks = cut(TEXT, method, size, overlap)
        const covered = new Uint8Array(TEXT.length)
        for (const { start, end, size: measured } of chunks) {
          expect(measured).toBe([...TEXT.slice(start, end)].length)
          expect(measured).toBeLessThanOrEqual(size)
          expect(measured).toBeGreaterThan(0)
          covered.fill(1, start, end)
        }
        const missed = [...TEXT].filter((char, at) => !covered[at] && char.trim() !== '')
        expect(missed, `${method} ${size}`).toEqual([])
        // Chunks come in the order of the text.
        expect(chunks.map((chunk) => chunk.start)).toEqual(
          chunks.map((chunk) => chunk.start).sort((a, b) => a - b),
        )
      }
    }
  })

  it('refuses an overlap as large as the chunk, and a text that is too long', () => {
    expect(() => cut('abc', 'fixed', 3, 3)).toThrow(ToolError)
    expect(() => cut('abc', 'fixed', 3, 3)).toThrow(/overlap must be smaller/)
    expect(() => cut('a'.repeat(MOST_TEXT + 1), 'fixed', 100)).toThrow(/longer than 200,000/)
    expect(cut('a'.repeat(MOST_TEXT), 'fixed', 50_000)).toHaveLength(4)
  })
})

describe('chunkParts', () => {
  it('says which chunks each stretch of the text is in', () => {
    const text = 'ab cd ef'
    const chunks = cut(text, 'words', 5, 2)
    expect(chunkParts(text, chunks)).toEqual([
      { text: 'ab ', chunks: [1] },
      { text: 'cd', chunks: [1, 2] },
      { text: ' ef', chunks: [2] },
    ])
  })

  it('leaves the white space between and around chunks to no chunk', () => {
    const text = ' ab  cd '
    expect(chunkParts(text, cut(text, 'words', 2))).toEqual([
      { text: ' ', chunks: [] },
      { text: 'ab', chunks: [1] },
      { text: '  ', chunks: [] },
      { text: 'cd', chunks: [2] },
      { text: ' ', chunks: [] },
    ])
  })

  it('finds the stretches that three chunks share', () => {
    const text = 'abcdefgh'
    const chunks = cut(text, 'fixed', 4, 3)
    const parts = chunkParts(text, chunks)
    expect(parts.map((part) => part.text).join('')).toBe(text)
    expect(parts.slice(0, 4)).toEqual([
      { text: 'a', chunks: [1] },
      { text: 'b', chunks: [1, 2] },
      { text: 'c', chunks: [1, 2, 3] },
      { text: 'd', chunks: [1, 2, 3, 4] },
    ])
    expect(chunkParts('', [])).toEqual([])
    expect(chunkParts('  ', [])).toEqual([{ text: '  ', chunks: [] }])
  })
})
