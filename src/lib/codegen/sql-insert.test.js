import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { cellValue, insertSql, sqlName, sqlValue } from './sql-insert.js'

const DATABASES = ['postgresql', 'mysql', 'sqlite', 'sqlserver']

describe('sqlName', () => {
  it('leaves a plain name bare', () => {
    for (const database of DATABASES) expect(sqlName('user_id', database)).toBe('user_id')
  })

  it.each([
    ['postgresql', '"order"', '"first name"', '"a""b"'],
    ['sqlite', '"order"', '"first name"', '"a""b"'],
    ['mysql', '`order`', '`first name`', '`a"b`'],
    ['sqlserver', '[order]', '[first name]', '[a"b]'],
  ])('quotes a reserved word or an odd name for %s', (database, reserved, spaced, quoted) => {
    expect(sqlName('order', database)).toBe(reserved)
    expect(sqlName('Order', database)).toBe(reserved.replace('o', 'O'))
    expect(sqlName('first name', database)).toBe(spaced)
    expect(sqlName('a"b', database)).toBe(quoted)
    expect(sqlName('1st', database)).toBe(spaced.replace('first name', '1st'))
  })

  it('doubles the closing mark of each database inside a name', () => {
    expect(sqlName('a`b', 'mysql')).toBe('`a``b`')
    expect(sqlName('a]b', 'sqlserver')).toBe('[a]]b]')
  })
})

describe('cellValue', () => {
  it('keeps every cell as text unless types are asked for', () => {
    expect(cellValue('42', false)).toBe('42')
    expect(cellValue('', false)).toBe('')
  })

  it('reads numbers, booleans and empty cells', () => {
    expect(cellValue('', true)).toBeNull()
    expect(cellValue('NULL', true)).toBeNull()
    expect(cellValue('null', true)).toBeNull()
    expect(cellValue('TRUE', true)).toBe(true)
    expect(cellValue('false', true)).toBe(false)
    expect(cellValue('42', true)).toEqual({ number: '42' })
    expect(cellValue('-0.50', true)).toEqual({ number: '-0.50' })
    expect(cellValue('1e9', true)).toEqual({ number: '1e9' })
    expect(cellValue('12345678901234567890.123', true)).toEqual({
      number: '12345678901234567890.123',
    })
  })

  it('leaves what only looks like a number as text', () => {
    for (const text of ['007', '1,000', '+1', '1.', '.5', '0x1F', 'nullable', ' 1'])
      expect(cellValue(text, true)).toBe(text)
  })
})

describe('sqlValue', () => {
  it('writes null, numbers and text', () => {
    for (const database of DATABASES) {
      expect(sqlValue(null, database)).toBe('NULL')
      expect(sqlValue(undefined, database)).toBe('NULL')
      expect(sqlValue(42, database)).toBe('42')
      expect(sqlValue({ number: '1.50' }, database)).toBe('1.50')
      expect(sqlValue("O'Brien", database)).toBe("'O''Brien'")
    }
  })

  it('writes a boolean as a word where the database has one', () => {
    expect(sqlValue(true, 'postgresql')).toBe('TRUE')
    expect(sqlValue(false, 'mysql')).toBe('FALSE')
    expect(sqlValue(true, 'sqlite')).toBe('1')
    expect(sqlValue(false, 'sqlite')).toBe('0')
    expect(sqlValue(true, 'sqlserver')).toBe('1')
    expect(sqlValue(false, 'sqlserver')).toBe('0')
  })

  it('doubles a backslash for MySQL only', () => {
    expect(sqlValue('C:\\temp', 'mysql')).toBe("'C:\\\\temp'")
    expect(sqlValue('C:\\temp', 'postgresql')).toBe("'C:\\temp'")
  })

  it('marks text outside ASCII for SQL Server only', () => {
    expect(sqlValue('caf\u{e9}', 'sqlserver')).toBe("N'caf\u{e9}'")
    expect(sqlValue('cafe', 'sqlserver')).toBe("'cafe'")
    expect(sqlValue('caf\u{e9}', 'sqlite')).toBe("'caf\u{e9}'")
  })
})

describe('insertSql', () => {
  const options = { table: 'people', database: 'postgresql' }
  const columns = ['id', 'name']
  const rows = [
    [1, 'Ada'],
    [2, null],
  ]

  it('writes one statement for all the rows', () => {
    expect(insertSql(columns, rows, options)).toBe(
      "INSERT INTO people (id, name) VALUES\n  (1, 'Ada'),\n  (2, NULL);",
    )
  })

  it('writes a statement per row', () => {
    expect(insertSql(columns, rows, { ...options, perRow: true })).toBe(
      "INSERT INTO people (id, name) VALUES (1, 'Ada');\nINSERT INTO people (id, name) VALUES (2, NULL);",
    )
  })

  it('quotes each part of a schema and table name on its own', () => {
    expect(insertSql(columns, rows, { table: ' public.user ', database: 'postgresql' })).toMatch(
      /^INSERT INTO public\."user" \(id, name\)/,
    )
    expect(insertSql(['select'], [[1]], { table: 'my table', database: 'sqlserver' })).toBe(
      'INSERT INTO [my table] ([select]) VALUES\n  (1);',
    )
  })

  it('treats a column that mixes kinds as text', () => {
    const mixed = [[1], ['two'], [true], [{ number: '4.0' }], [null], [{ a: 1 }]]
    expect(insertSql(['value'], mixed, options)).toBe(
      [
        'INSERT INTO people (value) VALUES',
        "  ('1'),",
        "  ('two'),",
        "  ('true'),",
        "  ('4.0'),",
        '  (NULL),',
        '  (\'{"a":1}\');',
      ].join('\n'),
    )
    // Numbers and booleans together are not one kind either.
    expect(insertSql(['value'], [[1], [true]], options)).toContain("('1'),\n  ('true');")
  })

  it('splits the rows into statements of 1,000', () => {
    const many = Array.from({ length: 2001 }, (_, i) => [i])
    const sql = insertSql(['n'], many, options)
    expect(sql.match(/INSERT INTO/g)).toHaveLength(3)
    expect(sql).toContain('  (999);\nINSERT INTO people (n) VALUES\n  (1000),')
    expect(sql.endsWith('INSERT INTO people (n) VALUES\n  (2000);')).toBe(true)
  })

  it('refuses a missing table name, missing rows and a nameless column', () => {
    expect(() => insertSql(columns, rows, { ...options, table: '  ' })).toThrow(ToolError)
    expect(() => insertSql(columns, [], options)).toThrow('There are no rows to insert.')
    expect(() => insertSql(['id', ' '], rows, options)).toThrow('Column 2 has no name.')
  })

  describe('with CREATE TABLE', () => {
    const typed = ['small', 'big', 'decimal', 'flag', 'day', 'moment', 'word', 'nothing', 'mixed']
    const data = [
      [1, { number: '3000000000' }, 1.5, true, '2026-01-31', '2026-01-31 10:15', 'a', null, 1],
      [-2, 4, { number: '2' }, false, '2026-02-01', '2026-02-01T08:00:00.5', 'b', undefined, 'x'],
    ]
    const create = (database, cols = typed, body = data) =>
      insertSql(cols, body, { table: 't', database, create: true }).split(';\n')[0]

    it.each([
      [
        'postgresql',
        'INTEGER',
        'BIGINT',
        'NUMERIC',
        'BOOLEAN',
        'DATE',
        'TIMESTAMP',
        'TEXT',
        'TEXT',
        'TEXT',
      ],
      [
        'mysql',
        'INT',
        'BIGINT',
        'DOUBLE',
        'BOOLEAN',
        'DATE',
        'DATETIME',
        'VARCHAR(255)',
        'VARCHAR(255)',
        'VARCHAR(255)',
      ],
      ['sqlite', 'INTEGER', 'INTEGER', 'REAL', 'INTEGER', 'TEXT', 'TEXT', 'TEXT', 'TEXT', 'TEXT'],
      [
        'sqlserver',
        'INT',
        'BIGINT',
        'FLOAT',
        'BIT',
        'DATE',
        'DATETIME2',
        'NVARCHAR(255)',
        'NVARCHAR(255)',
        'NVARCHAR(255)',
      ],
    ])('guesses the column types for %s', (database, ...types) => {
      const lines = typed.map((name, i) => `  ${name} ${types[i]}`)
      expect(create(database)).toBe(`CREATE TABLE t (\n${lines.join(',\n')}\n)`)
    })

    it('puts the table first and the rows after it', () => {
      const sql = insertSql(['id'], [[1]], { table: 't', database: 'sqlite', create: true })
      expect(sql).toBe('CREATE TABLE t (\n  id INTEGER\n);\n\nINSERT INTO t (id) VALUES\n  (1);')
    })

    it('picks a long text type for long text where the database has one', () => {
      const long = [['x'.repeat(256)]]
      expect(create('mysql', ['note'], long)).toContain('  note TEXT')
      expect(create('sqlserver', ['note'], long)).toContain('  note NVARCHAR(MAX)')
      expect(create('postgresql', ['note'], long)).toContain('  note TEXT')
      expect(create('mysql', ['note'], [['x'.repeat(255)]])).toContain('  note VARCHAR(255)')
    })

    it('measures a number in a mixed column as it is written', () => {
      const body = [[{ number: '1'.repeat(250) }], ['word']]
      expect(create('mysql', ['note'], body)).toContain('  note VARCHAR(255)')
    })
  })
})
