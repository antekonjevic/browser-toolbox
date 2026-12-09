import { jsonToMongoose, MODEL_NAME_FIELD } from '#lib/codegen/json-database.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Mongoose schema'

export const options = [MODEL_NAME_FIELD]

export const run = (input, { modelName }) => jsonToMongoose(input, { modelName })

export const examples = [
  {
    input:
      '[\n  {\n    "_id": { "$oid": "64f1c0a2b7e4a1d2c3f4a5b6" },\n    "name": "Ada",\n    "email": "ada@example.com",\n    "age": 36,\n    "tags": ["admin", "editor"],\n    "address": { "city": "Zagreb", "zip": "10000" },\n    "createdAt": { "$date": "2024-01-01T00:00:00Z" },\n    "updatedAt": { "$date": "2024-03-05T09:30:00Z" }\n  },\n  {\n    "_id": { "$oid": "64f1c0a2b7e4a1d2c3f4a5b7" },\n    "name": "Bo",\n    "email": null,\n    "tags": [],\n    "address": { "city": "Split" },\n    "createdAt": { "$date": "2024-02-01T00:00:00Z" },\n    "updatedAt": { "$date": "2024-02-01T00:00:00Z" }\n  }\n]',
    options: {
      modelName: 'User',
    },
    output:
      "import { model, Schema } from 'mongoose'\n\nconst userSchema = new Schema(\n  {\n    name: { type: String, required: true },\n    email: String,\n    age: Number,\n    tags: [String],\n    address: {\n      city: { type: String, required: true },\n      zip: String,\n    },\n  },\n  { timestamps: true },\n)\n\nexport const User = model('User', userSchema)",
  },
  {
    input:
      '{\n  "sku": "X-100",\n  "price": 19.99,\n  "stock": { "warehouse": 4, "shop": 1 },\n  "type": "book"\n}',
    options: {
      modelName: 'Product',
    },
    output:
      "import { model, Schema } from 'mongoose'\n\nconst productSchema = new Schema({\n  sku: { type: String, required: true },\n  price: { type: Number, required: true },\n  stock: {\n    warehouse: { type: Number, required: true },\n    shop: { type: Number, required: true },\n  },\n  type: { type: String },\n})\n\nexport const Product = model('Product', productSchema)",
  },
]

export const invalid = [
  '[1, 2, 3]',
  '{ "name": }',
  {
    input: '{ "a": 1 }',
    options: {
      modelName: '123',
    },
  },
]
