import { describe, expect, it } from 'vitest'
import { parseEnv, validateEnv } from './env.js'
import { ToolError } from '#toolkit/tool-error.js'

const values = (text) => parseEnv(text).entries.map(({ key, value }) => [key, value])

describe('parseEnv', () => {
  it('reads plain, exported and commented lines', () => {
    expect(values('\uFEFF# config\nA=1\r\nexport B = two  # note\n\n  C=\nD=x#y\nE=a b')).toEqual([
      ['A', '1'],
      ['B', 'two'],
      ['C', ''],
      ['D', 'x#y'],
      ['E', 'a b'],
    ])
  })

  it('reads quoted values, across lines, with escapes in double quotes', () => {
    expect(
      values(
        `S='a \\n "b"' # c\nD="line\\nnext \\"q\\" \\\\ \\x"\nM="one\ntwo"\nB=\`x 'y' "z"\`\nK=" spaced "`,
      ),
    ).toEqual([
      ['S', 'a \\n "b"'],
      ['D', 'line\nnext "q" \\ \\x'],
      ['M', 'one\ntwo'],
      ['B', `x 'y' "z"`],
      ['K', ' spaced '],
    ])
    expect(parseEnv('M="a\nb"\nN=1').entries.map((e) => e.line)).toEqual([1, 3])
  })

  it('collects errors with line numbers', () => {
    const { errors, entries } = parseEnv('JUST_A_NAME\n=1\n1A=x\nA B=1\nQ="open\nR=1\nZ=1')
    expect(errors).toEqual([
      { line: 1, message: 'there is no = between a name and a value.' },
      { line: 2, message: 'the name before = is missing.' },
      {
        line: 3,
        message: '"1A" is not a valid name. Use letters, digits and _, not starting with a digit.',
      },
      {
        line: 4,
        message: '"A B" is not a valid name. Use letters, digits and _, not starting with a digit.',
      },
      { line: 5, message: 'the value\'s " is never closed.' },
    ])
    expect(entries).toEqual([])
    expect(parseEnv("A='x' y\nB=1").errors).toEqual([
      { line: 1, message: "there is text after the closing '." },
    ])
  })

  it('warns about loose names, spaces, # and repeated keys', () => {
    expect(parseEnv('a.b=1\nC =1\nD= 2\nE=x#y\nF=a b\nC=3').warnings).toEqual([
      { line: 1, message: '"a.b" contains . or -, which shells cannot use in variable names.' },
      { line: 2, message: 'there are spaces around =, which shells do not allow.' },
      { line: 3, message: 'there are spaces around =, which shells do not allow.' },
      {
        line: 4,
        message:
          'the value contains #. Some loaders read it as a comment; quote the value to be safe.',
      },
      { line: 5, message: 'the value contains spaces. Quote it so shells read it as one value.' },
      { line: 6, message: 'C is already set on line 2.' },
    ])
  })
})

describe('validateEnv', () => {
  it('reports variables, empty values and warnings', () => {
    expect(validateEnv('A=1\nB=2')).toBe('Valid .env file.\n\nVariables: 2\nEmpty values: none')
    expect(validateEnv('A=\nB=\nA=1')).toBe(
      'Valid .env file.\n\nVariables: 2\nEmpty values: A, B\n\nWarning, line 3: A is already set on line 1.',
    )
  })

  it('lists every error, up to twenty', () => {
    expect(() => validateEnv('A\nB=1\nC')).toThrow(
      new ToolError(
        'Line 1: there is no = between a name and a value.\nLine 3: there is no = between a name and a value.',
      ),
    )
    expect(() => validateEnv(Array(25).fill('X').join('\n'))).toThrow(/Line 20: .*\n…and 5 more\.$/)
    expect(() => validateEnv(' \n ')).toThrow('There is no .env file to read.')
  })
})
