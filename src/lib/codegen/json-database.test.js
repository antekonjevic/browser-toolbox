import { describe, expect, it } from 'vitest'
import { jsonToMongoose, jsonToMysql, MODEL_NAME_FIELD, TABLE_NAME_FIELD } from './json-database.js'
import { ToolError } from '#toolkit/tool-error.js'

const DOCUMENTS = `[
  {
    "_id": { "$oid": "64f1c0a2b7e4a1d2c3f4a5b6" },
    "name": "Ada",
    "email": "ada@example.com",
    "age": 36,
    "active": true,
    "score": 4.5,
    "type": "admin",
    "tags": ["a", "b"],
    "address": { "street": "1 Main St", "city": "Zagreb", "geo": { "lat": 45.8, "lng": 16 }, "type": "home" },
    "orders": [{ "sku": "X1", "qty": 2, "shippedAt": "2024-05-01T10:00:00Z" }, { "sku": "X2", "qty": 1, "note": null }],
    "manager": "64f1c0a2b7e4a1d2c3f4a5b7",
    "balance": { "$numberDecimal": "10.50" },
    "visits": { "$numberLong": "9007199254740993" },
    "born": "1990-12-10",
    "matrix": [[1, 2], [3]],
    "extra": {},
    "anything": [1, "two"],
    "nothing": null,
    "empty": [],
    "mixed": 1,
    "createdAt": { "$date": "2024-01-01T00:00:00Z" },
    "updatedAt": "2024-01-02T00:00:00.000Z",
    "__v": 0
  },
  {
    "_id": { "$oid": "64f1c0a2b7e4a1d2c3f4a5b8" },
    "name": "Bo",
    "email": null,
    "age": 41,
    "active": false,
    "tags": [],
    "address": { "street": "2 Side St", "city": "Split" },
    "orders": [],
    "born": "not known",
    "mixed": "one",
    "first-name": "Bo",
    "createdAt": { "$date": "2024-01-01T00:00:00Z" },
    "updatedAt": "2024-01-02T00:00:00.000Z",
    "__v": 0
  }
]`

const ROWS = `[
  { "id": 1, "name": "Ada", "email": "ada@example.com", "age": 36, "big": 3000000000, "huge": 99999999999999999999, "price": 9.5, "ratio": 1, "active": true, "born": "1990-12-10", "seen": "2024-05-01T10:00:00Z", "at": "10:30:00", "tags": ["a"], "meta": { "a": 1 }, "bio": null, "mix": 1, "Name": "dup", "odd\`name": 1, "nothing": null },
  { "id": 2, "name": "Bo", "email": null, "age": 41, "big": 1, "huge": 1, "price": 3, "ratio": 2.5, "active": false, "born": "1985-01-02", "seen": "2024-05-02 11:00:00", "at": "11:00:00", "tags": [], "meta": null, "mix": "one", "nothing": null }
]`

const NOT_ROWS = 'The JSON must be an object, or an array of objects.'

describe('jsonToMongoose', () => {
  // Mongoose builds this schema, and both sample documents are valid in it.
  it('converts documents with nested objects, arrays and extended JSON', () => {
    expect(jsonToMongoose(DOCUMENTS, { modelName: 'User' }))
      .toBe(`import { model, Schema } from 'mongoose'

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: String,
    age: { type: Number, required: true },
    active: { type: Boolean, required: true },
    score: Number,
    type: { type: String },
    tags: [String],
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      geo: {
        lat: Number,
        lng: Number,
      },
      type: { type: String },
    },
    orders: [
      {
        sku: { type: String, required: true },
        qty: { type: Number, required: true },
        shippedAt: Date,
        note: Schema.Types.Mixed,
      },
    ],
    manager: Schema.Types.ObjectId,
    balance: Schema.Types.Decimal128,
    visits: BigInt,
    born: { type: String, required: true },
    matrix: [[Number]],
    extra: Schema.Types.Mixed,
    anything: [Schema.Types.Mixed],
    nothing: Schema.Types.Mixed,
    empty: [Schema.Types.Mixed],
    mixed: { type: Schema.Types.Mixed, required: true },
    'first-name': String,
  },
  { timestamps: true },
)

export const User = model('User', userSchema)`)
  })

  it('reads one document', () => {
    expect(jsonToMongoose(`{ "title": "Hello", "views": 3, "draft": false }`))
      .toBe(`import { model, Schema } from 'mongoose'

const itemSchema = new Schema({
  title: { type: String, required: true },
  views: { type: Number, required: true },
  draft: { type: Boolean, required: true },
})

export const Item = model('Item', itemSchema)`)
  })

  it('keeps an _id that is not an ObjectId', () => {
    expect(jsonToMongoose(`[{ "_id": 7, "name": "a" }, { "_id": 8, "name": "b" }]`))
      .toBe(`import { model, Schema } from 'mongoose'

const itemSchema = new Schema({
  _id: { type: Number, required: true },
  name: { type: String, required: true },
})

export const Item = model('Item', itemSchema)`)
  })

  it('writes an empty schema for a document with nothing to declare', () => {
    expect(jsonToMongoose(`{ "_id": "64f1c0a2b7e4a1d2c3f4a5b6", "__v": 0 }`))
      .toBe(`import { model, Schema } from 'mongoose'

const itemSchema = new Schema({})

export const Item = model('Item', itemSchema)`)
  })

  it('takes the last value of a key written twice', () => {
    expect(jsonToMongoose(`{ "a": 1, "a": "text" }`)).toBe(`import { model, Schema } from 'mongoose'

const itemSchema = new Schema({
  a: { type: String, required: true },
})

export const Item = model('Item', itemSchema)`)
  })

  it('does not turn on timestamps for createdAt alone', () => {
    expect(jsonToMongoose(`{ "createdAt": "2024-01-01T00:00:00Z", "updatedAt": 5 }`))
      .toBe(`import { model, Schema } from 'mongoose'

const itemSchema = new Schema({
  createdAt: { type: Date, required: true },
  updatedAt: { type: Number, required: true },
})

export const Item = model('Item', itemSchema)`)
  })

  it('names the model from the option', () => {
    expect(jsonToMongoose(`{ "a": 1 }`, { modelName: 'blog posts' }))
      .toBe(`import { model, Schema } from 'mongoose'

const blogPostsSchema = new Schema({
  a: { type: Number, required: true },
})

export const BlogPosts = model('BlogPosts', blogPostsSchema)`)
  })

  it('keeps the name clear of Schema', () => {
    expect(jsonToMongoose(`{ "a": 1 }`, { modelName: 'schema' }))
      .toBe(`import { model, Schema } from 'mongoose'

const schemaSchema = new Schema({
  a: { type: Number, required: true },
})

export const SchemaModel = model('SchemaModel', schemaSchema)`)
  })

  it('keeps the name clear of a leading digit', () => {
    expect(jsonToMongoose(`{ "a": 1 }`, { modelName: '2 factor' }))
      .toBe(`import { model, Schema } from 'mongoose'

const _2FactorSchema = new Schema({
  a: { type: Number, required: true },
})

export const _2Factor = model('_2Factor', _2FactorSchema)`)
  })

  it('reads the short forms of extended JSON numbers', () => {
    expect(
      jsonToMongoose(
        `{ "a": { "$numberInt": "1" }, "b": { "$numberDouble": "1.5" }, "d": [{ "$date": "2024-01-01T00:00:00Z" }], "e": [null] }`,
      ),
    ).toBe(`import { model, Schema } from 'mongoose'

const itemSchema = new Schema({
  a: { type: Number, required: true },
  b: { type: Number, required: true },
  d: [Date],
  e: [Schema.Types.Mixed],
})

export const Item = model('Item', itemSchema)`)
  })

  it('writes a key named type in full', () => {
    expect(
      jsonToMongoose(
        `{ "f": [{ "type": "x" }], "type": [1], "g": { "type": { "h": 1 } }, "i": { "type": [{ "j": true }] } }`,
      ),
    ).toBe(`import { model, Schema } from 'mongoose'

const itemSchema = new Schema({
  f: [
    {
      type: { type: String },
    },
  ],
  type: { type: [Number] },
  g: {
    type: {
      type: {
        h: { type: Number, required: true },
      },
    },
  },
  i: {
    type: {
      type: [
        {
          j: { type: Boolean, required: true },
        },
      ],
    },
  },
})

export const Item = model('Item', itemSchema)`)
  })

  it.each([
    ['[]', NOT_ROWS],
    ['[1, 2]', NOT_ROWS],
    ['[{ "a": 1 }, null]', NOT_ROWS],
    ['"text"', NOT_ROWS],
    ['', 'There is no JSON to read.'],
  ])('rejects %j', (input, message) => {
    expect(() => jsonToMongoose(input)).toThrow(new ToolError(message))
  })

  it('needs a model name with a letter', () => {
    expect(() => jsonToMongoose('{}', { modelName: ' 12 ' })).toThrow(
      new ToolError('Enter a model name with at least one letter.'),
    )
    expect(MODEL_NAME_FIELD.default).toBe('Item')
  })
})

describe('jsonToMysql', () => {
  // A MySQL grammar parses this statement.
  it('converts rows with every kind of value', () => {
    expect(jsonToMysql(ROWS, { tableName: 'people' })).toBe(`CREATE TABLE \`people\` (
  \`id\` INT NOT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`email\` VARCHAR(255),
  \`age\` INT NOT NULL,
  \`big\` BIGINT NOT NULL,
  \`huge\` DECIMAL(65, 0) NOT NULL,
  \`price\` DOUBLE NOT NULL,
  \`ratio\` DOUBLE NOT NULL,
  \`active\` BOOLEAN NOT NULL,
  \`born\` DATE NOT NULL,
  \`seen\` DATETIME NOT NULL,
  \`at\` TIME NOT NULL,
  \`tags\` JSON NOT NULL,
  \`meta\` JSON,
  \`bio\` VARCHAR(255),
  \`mix\` VARCHAR(255) NOT NULL,
  \`Name_2\` VARCHAR(255),
  \`odd\`\`name\` INT,
  \`nothing\` VARCHAR(255),
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('reads one row', () => {
    expect(jsonToMysql(`{ "id": "a1", "title": "Hello" }`)).toBe(`CREATE TABLE \`items\` (
  \`id\` VARCHAR(255) NOT NULL,
  \`title\` VARCHAR(255) NOT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('sizes whole numbers by their digits', () => {
    expect(
      jsonToMysql(
        `[{ "a": 2147483647, "b": 2147483648, "c": -2147483648, "d": -2147483649, "e": 9223372036854775807, "f": 9223372036854775808, "g": -9223372036854775808, "h": -9223372036854775809 }]`,
      ),
    ).toBe(`CREATE TABLE \`items\` (
  \`a\` INT NOT NULL,
  \`b\` BIGINT NOT NULL,
  \`c\` INT NOT NULL,
  \`d\` BIGINT NOT NULL,
  \`e\` BIGINT NOT NULL,
  \`f\` DECIMAL(65, 0) NOT NULL,
  \`g\` BIGINT NOT NULL,
  \`h\` DECIMAL(65, 0) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('uses DOUBLE for numbers with a fraction, alone or mixed with whole ones', () => {
    expect(jsonToMysql(`[{ "a": 1.5, "b": 1, "c": 1e3 }, { "a": 2.5, "b": 0.5, "c": 2 }]`))
      .toBe(`CREATE TABLE \`items\` (
  \`a\` DOUBLE NOT NULL,
  \`b\` DOUBLE NOT NULL,
  \`c\` DOUBLE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('uses text for values of several kinds', () => {
    expect(
      jsonToMysql(
        `[{ "a": 1, "b": true, "c": "2024-01-01" }, { "a": "one", "b": 0, "c": "soon" }]`,
      ),
    ).toBe(`CREATE TABLE \`items\` (
  \`a\` VARCHAR(255) NOT NULL,
  \`b\` VARCHAR(255) NOT NULL,
  \`c\` VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('uses JSON when any value is an object or an array', () => {
    expect(jsonToMysql(`[{ "a": 1 }, { "a": [1] }, { "a": {} }]`)).toBe(`CREATE TABLE \`items\` (
  \`a\` JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('leaves out the primary key when ids repeat', () => {
    expect(jsonToMysql(`[{ "id": 1 }, { "id": 1 }]`)).toBe(`CREATE TABLE \`items\` (
  \`id\` INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('leaves out the primary key when an id is null', () => {
    expect(jsonToMysql(`[{ "id": 1 }, { "id": null }]`)).toBe(`CREATE TABLE \`items\` (
  \`id\` INT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('leaves out the primary key for an id with a fraction', () => {
    expect(jsonToMysql(`[{ "id": 1.5 }, { "id": 2.5 }]`)).toBe(`CREATE TABLE \`items\` (
  \`id\` DOUBLE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('finds the id whatever its case', () => {
    expect(jsonToMysql(`[{ "ID": 10000000000 }, { "ID": 2 }]`)).toBe(`CREATE TABLE \`items\` (
  \`ID\` BIGINT NOT NULL,
  PRIMARY KEY (\`ID\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('quotes the table name', () => {
    expect(jsonToMysql(`{ "a": 1 }`, { tableName: ' odd`name ' }))
      .toBe(`CREATE TABLE \`odd\`\`name\` (
  \`a\` INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('takes the last value of a key written twice', () => {
    expect(jsonToMysql(`{ "a": 1, "a": "text" }`)).toBe(`CREATE TABLE \`items\` (
  \`a\` VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('renames a second column that differs only by case', () => {
    expect(jsonToMysql(`{ "a": 1, "A": 2, "a_2": 3 }`)).toBe(`CREATE TABLE \`items\` (
  \`a\` INT NOT NULL,
  \`A_2\` INT NOT NULL,
  \`a_2_2\` INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`)
  })

  it('sizes text columns by their longest value', () => {
    const type = (text) => jsonToMysql(JSON.stringify({ a: text })).split('\n')[1]
    expect(type('x'.repeat(255))).toBe('  `a` VARCHAR(255) NOT NULL')
    expect(type('é'.repeat(255))).toBe('  `a` VARCHAR(255) NOT NULL')
    expect(type('x'.repeat(256))).toBe('  `a` TEXT NOT NULL')
    expect(type('x'.repeat(65535))).toBe('  `a` TEXT NOT NULL')
    expect(type('é'.repeat(32768))).toBe('  `a` LONGTEXT NOT NULL')
  })

  it.each([
    ['[]', {}, NOT_ROWS],
    ['[[1]]', {}, NOT_ROWS],
    ['7', {}, NOT_ROWS],
    ['{ "a": 1 }', { tableName: '  ' }, 'Enter a table name.'],
    ['{ " ": 1 }', {}, 'A key is empty: MySQL needs a name for every column.'],
    ['{ "a": }', {}, 'Line 1, column 8: expected a value, found “}”.'],
  ])('rejects %j', (input, options, message) => {
    expect(() => jsonToMysql(input, options)).toThrow(new ToolError(message))
    expect(TABLE_NAME_FIELD.default).toBe('items')
  })
})
