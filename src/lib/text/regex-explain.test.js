import { describe, expect, it } from 'vitest'
import { FLAGS, explainRegex, formatExplanation } from './regex-explain.js'

/** The pieces as [token, meaning], with two spaces before the token for every group it is in. */
const pieces = (pattern, flags) =>
  explainRegex(pattern, flags).map(({ depth, token, meaning }) => [
    '  '.repeat(depth) + token,
    meaning,
  ])
const meanings = (pattern, flags) => explainRegex(pattern, flags).map(({ meaning }) => meaning)

describe('explainRegex', () => {
  it('reads a phone number pattern', () => {
    expect(pieces('^\\(?\\d{3}\\)?[-. ]?\\d{4}$')).toEqual([
      ['^', 'the start of the text'],
      ['\\(?', 'the character "(", optional'],
      ['\\d{3}', 'a digit (0 to 9), 3 times'],
      ['\\)?', 'the character ")", optional'],
      ['[-. ]?', 'one of: "-", ".", " ", optional'],
      ['\\d{4}', 'a digit (0 to 9), 4 times'],
      ['$', 'the end of the text'],
    ])
  })

  it('numbers and names the groups, and indents what is inside them', () => {
    expect(pieces('^(?<year>\\d{4})-((?:\\d)+)$', 'm')).toEqual([
      ['^', 'the start of a line'],
      ['(?<year>', 'group 1, named "year":'],
      ['  \\d{4}', 'a digit (0 to 9), 4 times'],
      [')', 'end of group 1'],
      ['-', 'the character "-"'],
      ['(', 'group 2:'],
      ['  (?:', 'a group that is not captured:'],
      ['    \\d', 'a digit (0 to 9)'],
      ['  )+', 'end of the group, one or more times'],
      [')', 'end of group 2'],
      ['$', 'the end of a line'],
    ])
  })

  it('reads look-arounds, back references and groups with flags of their own', () => {
    expect(pieces('(?=c)(?!d)(?<=e)(?<!f)(a)\\1\\k<n>\\12(?i-m:x)(?s:y)')).toEqual([
      ['(?=', 'followed by (the text is looked at, not taken):'],
      ['  c', 'the character "c"'],
      [')', 'end of the look-ahead'],
      ['(?!', 'not followed by:'],
      ['  d', 'the character "d"'],
      [')', 'end of the look-ahead'],
      ['(?<=', 'preceded by (the text is looked at, not taken):'],
      ['  e', 'the character "e"'],
      [')', 'end of the look-behind'],
      ['(?<!', 'not preceded by:'],
      ['  f', 'the character "f"'],
      [')', 'end of the look-behind'],
      ['(', 'group 1:'],
      ['  a', 'the character "a"'],
      [')', 'end of group 1'],
      ['\\1', 'the same text as group 1 matched'],
      ['\\k<n>', 'the same text as the group "n" matched'],
      ['\\12', 'the same text as group 12 matched'],
      ['(?i-m:', 'a group with its own flags (i-m):'],
      ['  x', 'the character "x"'],
      [')', 'end of the group'],
      ['(?s:', 'a group with its own flags (s):'],
      ['  y', 'the character "y"'],
      [')', 'end of the group'],
    ])
  })

  it('puts "or" level with the group it divides', () => {
    expect(pieces('a|b|(c|)')).toEqual([
      ['a', 'the character "a"'],
      ['|', 'or'],
      ['b', 'the character "b"'],
      ['|', 'or'],
      ['(', 'group 1:'],
      ['  c', 'the character "c"'],
      ['|', 'or'],
      [')', 'end of group 1'],
    ])
  })

  it('reads every way to repeat', () => {
    expect(pieces('a*b+c?d{1}e{2}f{2,}g{2,5}h*?i+?j??k{2,}?')).toEqual([
      ['a*', 'the character "a", zero or more times'],
      ['b+', 'the character "b", one or more times'],
      ['c?', 'the character "c", optional'],
      ['d{1}', 'the character "d", once'],
      ['e{2}', 'the character "e", 2 times'],
      ['f{2,}', 'the character "f", 2 or more times'],
      ['g{2,5}', 'the character "g", 2 to 5 times'],
      ['h*?', 'the character "h", zero or more times, as few as possible'],
      ['i+?', 'the character "i", one or more times, as few as possible'],
      ['j??', 'the character "j", optional, as few as possible'],
      ['k{2,}?', 'the character "k", 2 or more times, as few as possible'],
    ])
  })

  it('repeats only the last character of a run of text', () => {
    expect(pieces('colou?r')).toEqual([
      ['colo', 'the text "colo"'],
      ['u?', 'the character "u", optional'],
      ['r', 'the character "r"'],
    ])
    expect(pieces('\u{1f600}+ x', 'u')).toEqual([
      ['\u{1f600}+', 'the character "\u{1f600}", one or more times'],
      [' x', 'the text " x"'],
    ])
    expect(pieces(' +')).toEqual([[' +', 'a space, one or more times']])
  })

  it('repeats an escaped bracket or bar', () => {
    expect(pieces('\\|+\\(?')).toEqual([
      ['\\|+', 'the character "|", one or more times'],
      ['\\(?', 'the character "(", optional'],
    ])
  })

  it('reads a repeat sign with nothing to repeat as a plain character', () => {
    expect(pieces('*a')).toEqual([['*a', 'the text "*a"']])
    expect(pieces('a|+')).toEqual([
      ['a', 'the character "a"'],
      ['|', 'or'],
      ['+', 'the character "+"'],
    ])
    expect(pieces('(?)')[1]).toEqual(['  ?', 'the character "?"'])
    expect(pieces('^*')[1]).toEqual(['*', 'the character "*"'])
    expect(pieces('a{b')).toEqual([['a{b', 'the text "a{b"']])
  })

  it('reads the anchors and the dot by the flags', () => {
    expect(meanings('^.$')).toEqual([
      'the start of the text',
      'any character except a line break',
      'the end of the text',
    ])
    expect(meanings('^.$', 'ms')).toEqual([
      'the start of a line',
      'any character',
      'the end of a line',
    ])
  })

  it('reads the escapes', () => {
    expect(
      pieces('\\x41\\u00e9\\u{1F600}\\u{110000}\\cj\\p{L}\\P{Lu}\\0\\t\\n\\r\\f\\v', 'u'),
    ).toEqual([
      ['\\x41', 'the character U+0041 ("A")'],
      ['\\u00e9', 'the character U+00E9 ("\u{e9}")'],
      ['\\u{1F600}', 'the character U+1F600 ("\u{1f600}")'],
      ['\\u{110000}', 'a character'],
      ['\\cj', 'the control character Ctrl+J'],
      ['\\p{L}', 'a character with the Unicode property L'],
      ['\\P{Lu}', 'a character without the Unicode property Lu'],
      ['\\0', 'a NUL character'],
      ['\\t', 'a tab'],
      ['\\n', 'a line break (LF)'],
      ['\\r', 'a carriage return (CR)'],
      ['\\f', 'a form feed'],
      ['\\v', 'a vertical tab'],
    ])
    expect(meanings('\\d\\D\\w\\W\\s\\S\\b\\B')).toEqual([
      'a digit (0 to 9)',
      'any character but a digit',
      'a letter, digit or underscore',
      'any character but a letter, digit or underscore',
      'a space, tab or line break',
      'any character but a space, tab or line break',
      'a word boundary',
      'not a word boundary',
    ])
  })

  it('reads an escaped character as the character', () => {
    expect(pieces('a\\.\\/\\ b')).toEqual([['a\\.\\/\\ b', 'the text "a./ b"']])
    expect(pieces('\\.')).toEqual([['\\.', 'the character "."']])
    expect(pieces('a\\')).toEqual([
      ['a', 'the character "a"'],
      ['\\', 'a backslash with nothing after it'],
    ])
  })

  it('reads sets', () => {
    expect(
      pieces('[a-z0-9_][^abc][][^][\\d\\-x][\\x41-\\x5a][a\\-z][a-\\u007a][-a][a-][\\b\\1]'),
    ).toEqual([
      ['[a-z0-9_]', 'one of: "a" to "z", "0" to "9", "_"'],
      ['[^abc]', 'any character except: "a", "b", "c"'],
      ['[]', 'nothing: an empty set never matches'],
      ['[^]', 'any character, line breaks too'],
      ['[\\d\\-x]', 'one of: a digit (0 to 9), "-", "x"'],
      ['[\\x41-\\x5a]', 'one of: "A" to "Z"'],
      ['[a\\-z]', 'one of: "a", "-", "z"'],
      ['[a-\\u007a]', 'one of: "a" to "z"'],
      ['[-a]', 'one of: "-", "a"'],
      ['[a-]', 'one of: "a", "-"'],
      ['[\\b\\1]', 'one of: a backspace, "1"'],
    ])
    expect(pieces('[\\]x]+[(|)]')).toEqual([
      ['[\\]x]+', 'one of: "]", "x", one or more times'],
      ['[(|)]', 'one of: "(", "|", ")"'],
    ])
    expect(pieces('[a[b]')).toEqual([['[a[b]', 'one of: "a", "[", "b"']])
  })

  it('reads nested sets only in Unicode sets mode', () => {
    expect(pieces('[[a-z]--[aeiou]][^a&&b][ab]', 'v')).toEqual([
      ['[[a-z]--[aeiou]]', 'one of the characters this set works out to'],
      ['[^a&&b]', 'any character except the characters this set works out to'],
      ['[ab]', 'one of: "a", "b"'],
    ])
  })

  it('reads what does not add up as plain characters', () => {
    expect(pieces('a)')).toEqual([
      ['a', 'the character "a"'],
      [')', 'the character ")"'],
    ])
    expect(pieces('[abc')).toEqual([['[abc', 'one of: "a", "b", "c"']])
    expect(pieces('[ab\\')).toEqual([
      ['[ab\\', 'one of: "a", "b", a backslash with nothing after it'],
    ])
    expect(explainRegex('')).toEqual([])
  })
})

describe('formatExplanation', () => {
  it('lines the meanings up', () => {
    expect(formatExplanation(explainRegex('(a+)|\\d'))).toBe(
      [
        '(     group 1:',
        '  a+  the character "a", one or more times',
        ')     end of group 1',
        '|     or',
        '\\d    a digit (0 to 9)',
      ].join('\n'),
    )
  })

  it('stops lining up for a very long piece', () => {
    const text = formatExplanation(explainRegex('[abcdefghijklmnopqrstuvwxyz0123456789]x?'))
    const [first, second] = text.split('\n')
    expect(first.startsWith('[abcdefghijklmnopqrstuvwxyz0123456789]  one of: ')).toBe(true)
    expect(second).toBe(`${'x?'.padEnd(24)}  the character "x", optional`)
  })

  it('gives nothing for no pieces', () => {
    expect(formatExplanation([])).toBe('')
  })
})

describe('FLAGS', () => {
  it('explains every flag JavaScript has', () => {
    expect(Object.keys(FLAGS).sort().join('')).toBe('dgimsuvy')
    for (const flag of Object.keys(FLAGS)) expect(() => new RegExp('', flag)).not.toThrow()
  })
})
