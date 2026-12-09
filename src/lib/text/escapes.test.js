import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  jsonEscape,
  jsonUnescape,
  regexEscape,
  regexUnescape,
  shellEscape,
  shellWords,
  sqlEscape,
  sqlUnescape,
} from './escapes.js'

// Text with a bit of everything that needs care somewhere.
const AWKWARD = [
  '',
  'plain',
  "it's",
  'say "hi"',
  'back\\slash',
  'line\nbreak\r\n\ttab',
  '$HOME `id` $(id) !history',
  'caf\u{e9} \u{1f600} \u{65e5}\u{672c}',
  '100% _sure_ *?[a]{1}|(x)^$.+/',
  "'",
  "''",
  '\\',
  ' lead and trail ',
  '\b\f\v\u{1b}\u{7f}\u{1}',
]

describe('jsonEscape', () => {
  it('escapes what JSON has to', () => {
    expect(jsonEscape('say "hi"\n\\ \t\u{1}')).toBe('say \\"hi\\"\\n\\\\ \\t\\u0001')
    expect(jsonEscape('caf\u{e9}')).toBe('caf\u{e9}')
  })

  it('adds the quotes when asked', () => {
    expect(jsonEscape('a', { quotes: true })).toBe('"a"')
  })

  it('writes everything outside ASCII as escapes when asked', () => {
    expect(jsonEscape('caf\u{e9} \u{1f600}', { ascii: true })).toBe('caf\\u00e9 \\ud83d\\ude00')
  })

  it('reads back to the same text', () => {
    for (const text of AWKWARD) {
      expect(jsonUnescape(jsonEscape(text, { quotes: true }))).toBe(text)
      expect(jsonUnescape(jsonEscape(text, { quotes: true, ascii: true }))).toBe(text)
      expect(JSON.parse(jsonEscape(text, { quotes: true, ascii: true }))).toBe(text)
    }
  })
})

describe('jsonUnescape', () => {
  it('reads with or without the quotes', () => {
    expect(jsonUnescape('  "a\\tb"  ')).toBe('a\tb')
    expect(jsonUnescape('a\\u00e9\\/b')).toBe('a\u{e9}/b')
    expect(jsonUnescape(' a ')).toBe(' a ')
    expect(jsonUnescape('"')).toBe('"')
  })

  it('lets bare quotes and real line breaks through', () => {
    expect(jsonUnescape('say "hi"\nthere')).toBe('say "hi"\nthere')
    expect(jsonUnescape('"say "hi""')).toBe('say "hi"')
  })

  it('refuses a backslash JSON does not know', () => {
    expect(() => jsonUnescape('a\\x41')).toThrow(ToolError)
    expect(() => jsonUnescape('a\\u12')).toThrow(ToolError)
    expect(() => jsonUnescape('ends with \\')).toThrow(ToolError)
  })
})

describe('sqlEscape', () => {
  it('doubles the quote in standard SQL', () => {
    expect(sqlEscape("it's")).toBe("'it''s'")
    expect(sqlEscape("it's \\ \n", { quotes: false })).toBe("it''s \\ \n")
  })

  it('uses backslashes for MySQL', () => {
    expect(sqlEscape('a\'b"c\\d\ne\rf\0g\u{1a}h', { dialect: 'mysql' })).toBe(
      "'a\\'b\\\"c\\\\d\\ne\\rf\\0g\\Zh'",
    )
  })

  it("writes a PostgreSQL E'' string", () => {
    expect(sqlEscape("a'b\\c\nd\re\tf\bg\fh", { dialect: 'postgres' })).toBe(
      "E'a''b\\\\c\\nd\\re\\tf\\bg\\fh'",
    )
    expect(sqlEscape('a\nb', { dialect: 'postgres', quotes: false })).toBe('a\\nb')
  })

  it('refuses a NUL character except for MySQL', () => {
    expect(() => sqlEscape('a\0b')).toThrow(ToolError)
    expect(() => sqlEscape('a\0b', { dialect: 'postgres' })).toThrow('NUL')
  })

  it.each(['standard', 'mysql', 'postgres'])('reads back to the same text: %s', (dialect) => {
    for (const text of AWKWARD) {
      expect(sqlUnescape(sqlEscape(text, { dialect }), { dialect })).toBe(text)
    }
  })
})

describe('sqlUnescape', () => {
  it('takes the quotes and their letter away', () => {
    expect(sqlUnescape("'it''s'")).toBe("it's")
    expect(sqlUnescape("N'caf\u{e9}'")).toBe('caf\u{e9}')
    expect(sqlUnescape(" E'a''b' ")).toBe("a'b")
    expect(sqlUnescape("it''s")).toBe("it's")
  })

  it('leaves backslashes alone in standard SQL', () => {
    expect(sqlUnescape("'a\\nb'")).toBe('a\\nb')
  })

  it('reads the MySQL escapes', () => {
    const read = (text) => sqlUnescape(text, { dialect: 'mysql' })
    expect(read("'a\\nb\\tc\\0d\\Ze\\\\f\\'g\\\"h''i'")).toBe("a\nb\tc\0d\u{1a}e\\f'g\"h'i")
    // The backslash stays before % and _, where LIKE needs it.
    expect(read('100\\% \\_sure')).toBe('100\\% \\_sure')
    // Any other letter stands for itself.
    expect(read('\\q\\x41\\f')).toBe('qx41f')
    expect(read('ends \\')).toBe('ends \\')
  })

  it('reads the PostgreSQL escapes', () => {
    const read = (text) => sqlUnescape(text, { dialect: 'postgres' })
    expect(read("E'a\\nb\\tc\\bd\\fe\\rf'")).toBe('a\nb\tc\bd\fe\rf')
    expect(read('\\x41\\x4a\\u00e9\\101\\7')).toBe('AJ\u{e9}A\u{7}')
    expect(read('\\q\\%\\Z')).toBe('q%Z')
  })
})

describe('shellEscape', () => {
  it('wraps in single quotes', () => {
    expect(shellEscape('a b')).toBe("'a b'")
    expect(shellEscape("it's $HOME")).toBe("'it'\\''s $HOME'")
    expect(shellEscape('')).toBe("''")
  })

  it('wraps in double quotes', () => {
    expect(shellEscape('say "hi" to $USER `id` \\', 'double')).toBe(
      '"say \\"hi\\" to \\$USER \\`id\\` \\\\"',
    )
  })

  it("writes a $'' string", () => {
    expect(shellEscape("a\nb\tc\rd\\e'f\u{1}\u{7f}", 'ansi')).toBe(
      "$'a\\nb\\tc\\rd\\\\e\\'f\\x01\\x7f'",
    )
  })

  it('writes for PowerShell', () => {
    expect(shellEscape("it's $env:HOME", 'powershell')).toBe("'it''s $env:HOME'")
  })

  it('refuses a NUL character', () => {
    expect(() => shellEscape('a\0b')).toThrow(ToolError)
  })

  it.each([
    ['single', 'posix'],
    ['double', 'posix'],
    ['ansi', 'posix'],
    ['powershell', 'powershell'],
  ])('reads back to the same word: %s', (style, reader) => {
    for (const text of AWKWARD) {
      expect(shellWords(shellEscape(text, style), reader)).toEqual([text])
    }
  })
})

describe('shellWords', () => {
  it('splits at white space outside quotes', () => {
    expect(shellWords('  git commit\t-m\n"first try"  ')).toEqual([
      'git',
      'commit',
      '-m',
      'first try',
    ])
    expect(shellWords('')).toEqual([])
    expect(shellWords('   ')).toEqual([])
  })

  it('joins pieces that touch into one word', () => {
    expect(shellWords(`a'b c'"d e"f\\ g`)).toEqual(['ab cd ef g'])
    expect(shellWords(`'' "" x`)).toEqual(['', '', 'x'])
  })

  it('takes backslashes away as the shell does', () => {
    expect(shellWords('a\\ b \\$HOME \\\\ end\\')).toEqual(['a b', '$HOME', '\\', 'end'])
    // A backslash before a line break joins the lines.
    expect(shellWords('one\\\ntwo')).toEqual(['onetwo'])
    expect(shellWords('"one\\\ntwo"')).toEqual(['onetwo'])
  })

  it('keeps a backslash in double quotes unless it comes before a special character', () => {
    expect(shellWords('"a\\nb \\"q\\" \\$x \\`y\\` \\\\"')).toEqual(['a\\nb "q" $x `y` \\'])
    expect(shellWords('"$HOME"')).toEqual(['$HOME'])
  })

  it("reads the escapes of a $'' string", () => {
    expect(shellWords("$'a\\nb\\tc\\rd'")).toEqual(['a\nb\tc\rd'])
    expect(shellWords("$'\\a\\b\\e\\E\\f\\v'")).toEqual(['\u{7}\b\u{1b}\u{1b}\f\v'])
    expect(shellWords("$'\\x41\\u00e9\\U0001f600\\101\\7'")).toEqual(['A\u{e9}\u{1f600}A\u{7}'])
    expect(shellWords("$'it\\'s \\\"so\\\" \\\\ \\q'")).toEqual(['it\'s "so" \\ q'])
    // A number past the last character is not a character.
    expect(shellWords("$'\\UFFFFFFFF'")).toEqual(['UFFFFFFFF'])
  })

  it('names the quote that is never closed', () => {
    expect(() => shellWords("it's")).toThrow('A single quote is opened but never closed.')
    expect(() => shellWords('say "hi')).toThrow('A double quote is opened but never closed.')
    expect(() => shellWords("$'a\\nb")).toThrow('A single quote is opened but never closed.')
    expect(() => shellWords("$'ends \\")).toThrow(ToolError)
    expect(() => shellWords("'it''s", 'powershell')).toThrow(ToolError)
  })

  it('reads PowerShell quoting', () => {
    const read = (text) => shellWords(text, 'powershell')
    expect(read("'it''s' 'a''b''c'")).toEqual(["it's", "a'b'c"])
    expect(read('"say ""hi"" `"now`"" "a`nb`tc`rd`0e" "x`qy"')).toEqual([
      'say "hi" "now"',
      'a\nb\tc\rd\0e',
      'xqy',
    ])
    expect(read('a` b one`\ntwo end`')).toEqual(['a b', 'onetwo', 'end'])
    // The backslash is an ordinary character, and $'…' is not a kind of string.
    expect(read('C:\\temp')).toEqual(['C:\\temp'])
    expect(read("$'a'")).toEqual(['$a'])
    expect(() => read('"ends `')).toThrow('A double quote is opened but never closed.')
  })
})

describe('regexEscape', () => {
  it('escapes everything a pattern gives a meaning to', () => {
    expect(regexEscape('a.b*c+d?e^f$g|h(i)j[k]l{m}n\\o')).toBe(
      'a\\.b\\*c\\+d\\?e\\^f\\$g\\|h\\(i\\)j\\[k\\]l\\{m\\}n\\\\o',
    )
  })

  it('escapes the slash and line breaks unless told not to', () => {
    expect(regexEscape('a/b\nc\rd\te\ff\vg')).toBe('a\\/b\\nc\\rd\\te\\ff\\vg')
    expect(regexEscape('a/b\nc', { slash: false, breaks: false })).toBe('a/b\nc')
    expect(regexEscape('a/b\nc', { slash: false })).toBe('a/b\\nc')
  })

  it('makes a pattern that matches exactly the text, and reads back to it', () => {
    for (const text of AWKWARD) {
      for (const options of [{}, { slash: false, breaks: false }]) {
        const pattern = regexEscape(text, options)
        expect(new RegExp(`^${pattern}$`, 'u').test(text)).toBe(true)
        expect(new RegExp(`^${pattern}$`).test(text)).toBe(true)
        expect(regexUnescape(pattern)).toBe(text)
      }
    }
  })
})

describe('regexUnescape', () => {
  it('reads character codes', () => {
    expect(regexUnescape('\\x41\\u00e9\\u{1f600}\\0')).toBe('A\u{e9}\u{1f600}\0')
  })

  it('takes the backslash off anything else that is not a letter', () => {
    expect(regexUnescape('\\-\\ \\/\\#')).toBe('- /#')
  })

  it('refuses an escape that stands for more than a character', () => {
    for (const escape of ['\\d', '\\w', '\\b', '\\1', '\\S', '\\x4', '\\u12'])
      expect(() => regexUnescape(`a${escape}z`)).toThrow(ToolError)
    expect(() => regexUnescape('\\d')).toThrow('\\d is not an escaped character')
  })

  it('refuses a code past the last character', () => {
    expect(() => regexUnescape('\\u{110000}')).toThrow('\\u{110000} is past the last character')
  })

  it('keeps a backslash at the very end', () => {
    expect(regexUnescape('a\\')).toBe('a\\')
  })
})
