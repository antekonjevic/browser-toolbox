import { describe, expect, it } from 'vitest'
import { shellCommands, shellQuote } from './shell-words.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('shellCommands', () => {
  it('splits a command into words', () => {
    expect(shellCommands('docker run  -d\tnginx')).toEqual([['docker', 'run', '-d', 'nginx']])
    expect(shellCommands('')).toEqual([])
    expect(shellCommands('  \n \n')).toEqual([])
  })

  it('reads quotes as a shell does', () => {
    expect(shellCommands(`a 'one two' "three four" fi've' ''`)).toEqual([
      ['a', 'one two', 'three four', 'five', ''],
    ])
    expect(shellCommands(String.raw`"a \"b\" \\ \$c \d \` e"`)).toEqual([['a "b" \\ $c \\d ` e']])
    expect(shellCommands('"one \\\ntwo"')).toEqual([['one two']])
    expect(shellCommands(String.raw`a\ b \"c\" d\\e`)).toEqual([['a b', '"c"', 'd\\e']])
    expect(shellCommands('"ends with \\\\"')).toEqual([['ends with \\']])
  })

  it('keeps what the shell would fill in', () => {
    expect(shellCommands('-v $(pwd):/app -e A=$B -e "C=${D:-e f}" $(cat a (b) c) $(open')).toEqual([
      ['-v', '$(pwd):/app', '-e', 'A=$B', '-e', 'C=${D:-e f}', '$(cat a (b) c)', '$(open'],
    ])
  })

  it('writes a dollar sign that is not filled in as asked', () => {
    const options = { literalDollar: '$$' }
    expect(shellCommands(String.raw`'$a' "\$b" \$c $d "$e"`, options)).toEqual([
      ['$$a', '$$b', '$$c', '$d', '$e'],
    ])
    expect(shellCommands(String.raw`'$a' \$c`)).toEqual([['$a', '$c']])
  })

  it('goes on to the next line after \\, ` or ^', () => {
    expect(shellCommands('a \\\n  b \\  \r\n c')).toEqual([['a', 'b', 'c']])
    expect(shellCommands('a `\n b')).toEqual([['a', 'b']])
    expect(shellCommands('a ^\r\n b')).toEqual([['a', 'b']])
    expect(shellCommands('a`b^c')).toEqual([['a`b^c']])
  })

  it('starts a new command at a line break and at ; | &', () => {
    expect(shellCommands('a b\nc && d || e; f | g & h')).toEqual([
      ['a', 'b'],
      ['c'],
      ['d'],
      ['e'],
      ['f'],
      ['g'],
      ['h'],
    ])
  })

  it('leaves out comments', () => {
    expect(shellCommands('# first\na b # rest\nc#d # end')).toEqual([['a', 'b'], ['c#d']])
  })

  it('takes a backslash at the very end as nothing', () => {
    expect(shellCommands('a \\')).toEqual([['a', '']])
  })

  it.each([
    ["a 'never closed", "Line 1, column 3: this quote is never closed with '."],
    ['a\n"never closed', 'Line 2, column 1: this quote is never closed with ".'],
    ['"ends \\', 'Line 1, column 1: this quote is never closed with ".'],
  ])('rejects %j', (text, message) => {
    expect(() => shellCommands(text)).toThrow(new ToolError(message))
  })
})

describe('shellQuote', () => {
  it.each([
    ['plain', 'plain'],
    ['a/b.c:d=e,f@g%h+i-j_k', 'a/b.c:d=e,f@g%h+i-j_k'],
    ['two words', "'two words'"],
    ['', "''"],
    ["it's", "'it'\\''s'"],
    ['$HOME', "'$HOME'"],
    ['a;b', "'a;b'"],
  ])('%j → %s', (word, expected) => {
    expect(shellQuote(word)).toBe(expected)
  })
})
