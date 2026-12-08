import { describe, expect, it } from 'vitest'
import { findDuplicates, mergeColumns, splitColumn, validateCsv } from './csv-tools.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('validateCsv', () => {
  it('reports the shape of valid CSV', () => {
    expect(validateCsv('a;b\n1;2\n\n3;4')).toBe(
      'Valid CSV.\n\nDelimiter: semicolon\nRows: a header and 2 data rows\nColumns: 2',
    )
    expect(validateCsv('1,2', { header: false })).toBe(
      'Valid CSV.\n\nDelimiter: comma\nRows: 1\nColumns: 2',
    )
    expect(validateCsv('a\n1', { delimiter: '\t' })).toContain('a header and 1 data row\n')
  })

  it('warns about blank and repeated header names', () => {
    expect(validateCsv('id,,name,id, ,id\n1,2,3,4,5,6')).toBe(
      'Valid CSV.\n\nDelimiter: comma\nRows: a header and 1 data row\nColumns: 6\n\n' +
        'Warning: columns 2, 5 have no header name.\n' +
        'Warning: the header "id" is used 3 times (columns 1, 4, 6).',
    )
    expect(validateCsv('a,\n1,2')).toContain('Warning: column 2 has no header name.')
    expect(validateCsv('a,a', { header: false })).not.toContain('Warning')
  })

  it('reports rows with a different number of fields by line', () => {
    expect(() => validateCsv('a,b\n1\n"x\ny",2\n3,4,5')).toThrow(
      new ToolError(
        'The first row has 2 fields, but 2 rows have a different number: line 2 (1), line 5 (3).',
      ),
    )
    expect(() => validateCsv('a\n1,2')).toThrow(
      'The first row has 1 field, but 1 row has a different number: line 2 (2).',
    )
    const many = ['a,b', ...Array(12).fill('1')].join('\n')
    expect(() => validateCsv(many)).toThrow(/line 11 \(1\) and 2 more\.$/)
  })

  it('refuses empty and badly quoted CSV', () => {
    expect(() => validateCsv(' \n')).toThrow('There is no CSV to read.')
    expect(() => validateCsv('a,"b')).toThrow(ToolError)
  })
})

describe('findDuplicates', () => {
  const people = 'name,city\nAda,London\nAlan,Wilmslow\nada,London\nAda,London\nAlan,Wilmslow'

  it('lists repeated rows with their lines', () => {
    expect(findDuplicates(people)).toBe(
      '2 duplicate rows (2 groups):\n\nLines 2, 5: Ada,London\nLines 3, 6: Alan,Wilmslow',
    )
    expect(findDuplicates(people, { ignoreCase: true })).toBe(
      '3 duplicate rows (2 groups):\n\nLines 2, 4, 5: Ada,London\nLines 3, 6: Alan,Wilmslow',
    )
    expect(findDuplicates('a\n1\n2')).toBe('No duplicate rows.')
  })

  it('compares only the columns given', () => {
    expect(findDuplicates('n;c\nA;x\nB;x;extra', { columns: 'c' })).toBe(
      '1 duplicate row (1 group):\n\nLines 2, 3: A;x',
    )
    expect(findDuplicates('A,x\nB,x', { header: false, columns: '2' })).toContain('Lines 1, 2')
  })

  it('treats missing fields as empty', () => {
    expect(findDuplicates('n,c,z\nA,x\nB,x', { columns: 'z' })).toContain('Lines 2, 3: A,x')
  })

  it('removes repeated rows, keeping the first', () => {
    expect(findDuplicates(people, { action: 'remove' })).toBe(
      'name,city\nAda,London\nAlan,Wilmslow\nada,London',
    )
    expect(findDuplicates('x\nx', { header: false, action: 'remove' })).toBe('x')
  })

  it('names unknown columns', () => {
    expect(() => findDuplicates(people, { columns: 'town' })).toThrow(
      'There is no column "town". The columns are: name, city.',
    )
  })
})

describe('splitColumn', () => {
  it('splits a column into numbered columns in its place', () => {
    expect(splitColumn('id,name,age\n1,Ada King Lovelace,36\n2,Alan,41', { column: 'name' })).toBe(
      'id,name_1,name_2,name_3,age\n1,Ada,King,Lovelace,36\n2,Alan,,,41',
    )
  })

  it('stops at a number of parts, keeping the rest together', () => {
    expect(splitColumn('when\n2024-01-15', { column: '1', separator: '-', limit: 2 })).toBe(
      'when_1,when_2\n2024,01-15',
    )
    expect(splitColumn('a/b', { header: false, column: '1', separator: '/', limit: 5 })).toBe('a,b')
  })

  it('works without a header and on short rows', () => {
    expect(splitColumn('x;a b\ny', { header: false, column: '2' })).toBe('x;a;b\ny;;')
    expect(splitColumn('h\n', { column: 'h' })).toBe('h_1')
  })

  it('needs a separator and a column', () => {
    expect(() => splitColumn('a\n1', { column: 'a', separator: '' })).toThrow(
      'Enter the separator to split at.',
    )
    expect(() => splitColumn('a\n1', { column: ' ' })).toThrow('Enter a column name or number.')
    expect(() => splitColumn('a\n1', { header: false, column: '3' })).toThrow(
      'There is no column 3. Enter a number from 1 to 1.',
    )
  })
})

describe('mergeColumns', () => {
  const names = 'id,first,last,age\n1,Ada,Lovelace,36\n2,Alan,,41'

  it('merges columns where the first of them was', () => {
    expect(mergeColumns(names, { columns: 'first, last' })).toBe(
      'id,first_last,age\n1,Ada Lovelace,36\n2,Alan,41',
    )
    expect(mergeColumns(names, { columns: 'LAST,first', separator: ', ', name: 'Name' })).toBe(
      'id,Name,age\n1,"Lovelace, Ada",36\n2,Alan,41',
    )
  })

  it('works without a header and on short rows', () => {
    expect(mergeColumns('a;b;c\nd', { header: false, columns: '2,3', separator: '-' })).toBe(
      'a;b-c\nd;',
    )
  })

  it('needs two different columns', () => {
    expect(() => mergeColumns(names, { columns: 'first' })).toThrow(
      'Enter at least two columns to merge, separated by commas.',
    )
    expect(() => mergeColumns(names, { columns: 'first,2' })).toThrow(
      'Each column can be merged only once.',
    )
  })
})
