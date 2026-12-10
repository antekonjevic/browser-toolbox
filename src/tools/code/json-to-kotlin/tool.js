import { ROOT_NAME_FIELD } from '#lib/codegen/json-shape.js'
import { jsonToKotlin } from '#lib/codegen/type-generators.js'

export const inputLabel = 'JSON'
export const outputLabel = 'Kotlin'

export const options = [ROOT_NAME_FIELD]

export const run = (input, { rootName }) => jsonToKotlin(input, { rootName })

export const examples = [
  {
    input:
      '{\n  "id": 42,\n  "name": "Ada Lovelace",\n  "email": null,\n  "tags": ["math", "poetry"],\n  "address": {"city": "London", "zip_code": "W1"}\n}',
    output:
      'import kotlinx.serialization.SerialName\nimport kotlinx.serialization.Serializable\nimport kotlinx.serialization.json.JsonElement\n\n@Serializable\ndata class Root(\n    val id: Long,\n    val name: String,\n    val email: JsonElement,\n    val tags: List<String>,\n    val address: Address,\n)\n\n@Serializable\ndata class Address(\n    val city: String,\n    @SerialName("zip_code")\n    val zipCode: String,\n)',
  },
  {
    input:
      '[\n  {"id": 1, "title": "Notes", "done": true},\n  {"id": 2, "title": "Draft", "score": 4.5}\n]',
    options: { rootName: 'Task' },
    output:
      'import kotlinx.serialization.Serializable\n\ntypealias Task = List<TaskItem>\n\n@Serializable\ndata class TaskItem(\n    val id: Long,\n    val title: String,\n    val done: Boolean? = null,\n    val score: Double? = null,\n)',
  },
]

export const invalid = ['{"id": 1,}', { input: '{"a": 1}', options: { rootName: '123' } }]
