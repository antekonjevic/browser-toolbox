import { ROOT_NAME_FIELD } from '#lib/codegen/json-shape.js'
import { jsonToRust } from '#lib/codegen/type-generators.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Rust'

export const options = [ROOT_NAME_FIELD]

export const run = (input, { rootName }) => jsonToRust(input, { rootName })

export const examples = [
  {
    input:
      '{\n  "id": 42,\n  "name": "Ada Lovelace",\n  "email": null,\n  "tags": ["math", "poetry"],\n  "address": {"city": "London", "zip_code": "W1"}\n}',
    output:
      'use serde::{Deserialize, Serialize};\nuse serde_json::Value;\n\n#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct Root {\n    pub id: i64,\n    pub name: String,\n    pub email: Value,\n    pub tags: Vec<String>,\n    pub address: Address,\n}\n\n#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct Address {\n    pub city: String,\n    pub zip_code: String,\n}',
  },
  {
    input:
      '[\n  {"id": 1, "title": "Notes", "done": true},\n  {"id": 2, "title": "Draft", "score": 4.5}\n]',
    options: { rootName: 'Task' },
    output:
      'use serde::{Deserialize, Serialize};\n\npub type Task = Vec<TaskItem>;\n\n#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct TaskItem {\n    pub id: i64,\n    pub title: String,\n    pub done: Option<bool>,\n    pub score: Option<f64>,\n}',
  },
]

export const invalid = ['{"id": 1,}', { input: '{"a": 1}', options: { rootName: '123' } }]
