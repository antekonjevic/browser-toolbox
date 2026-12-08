import { describe, expect, it } from 'vitest'
import {
  jsonToGo,
  jsonToKotlin,
  jsonToPydantic,
  jsonToPython,
  jsonToRust,
  jsonToSchema,
  jsonToTypeScript,
  jsonToZod,
} from './type-generators.js'
import { ToolError } from '#toolkit/tool-error.js'

const SAMPLE = JSON.stringify({
  id: 1,
  'first-name': 'Ada',
  score: 9.5,
  type: 'x',
  tags: ['a'],
  users: [
    { id: 1, nick: 'x' },
    { id: 2, nick: null, email: 'e' },
  ],
  mixed: [1, 'a'],
  meta: {},
  empty: [],
  gone: null,
})

describe('jsonToTypeScript', () => {
  it('writes interfaces, root first', () => {
    expect(jsonToTypeScript(SAMPLE)).toBe(`export interface Root {
  id: number;
  "first-name": string;
  score: number;
  type: string;
  tags: string[];
  users: User[];
  mixed: (number | string)[];
  meta: Meta;
  empty: unknown[];
  gone: null;
}

export interface User {
  id: number;
  nick: string | null;
  email?: string;
}

export interface Meta {
}`)
  })

  it('aliases a root that is not an object', () => {
    expect(jsonToTypeScript('[{"a": 1}, null]', { rootName: 'items' })).toBe(
      'export type Items = (ItemsItem | null)[];\n\nexport interface ItemsItem {\n  a: number;\n}',
    )
    expect(jsonToTypeScript('true')).toBe('export type Root = boolean;')
    expect(() => jsonToTypeScript('{}', { rootName: '!' })).toThrow(ToolError)
  })
})

describe('jsonToZod', () => {
  it('writes schemas, dependencies first, with inferred types', () => {
    expect(jsonToZod(SAMPLE)).toBe(`import { z } from 'zod'

export const UserSchema = z.object({
  id: z.number().int(),
  nick: z.string().nullable(),
  email: z.string().optional(),
})
export type User = z.infer<typeof UserSchema>

export const MetaSchema = z.object({})
export type Meta = z.infer<typeof MetaSchema>

export const RootSchema = z.object({
  id: z.number().int(),
  'first-name': z.string(),
  score: z.number(),
  type: z.string(),
  tags: z.array(z.string()),
  users: z.array(UserSchema),
  mixed: z.array(z.union([z.number().int(), z.string()])),
  meta: MetaSchema,
  empty: z.array(z.unknown()),
  gone: z.null(),
})
export type Root = z.infer<typeof RootSchema>`)
    expect(jsonToZod(`{"it's": 1}`)).toContain(`'it\\'s': z.number().int(),`)
    expect(jsonToZod('[1]')).toBe(
      "import { z } from 'zod'\n\nexport const RootSchema = z.array(z.number().int())\nexport type Root = z.infer<typeof RootSchema>",
    )
  })
})

describe('jsonToGo', () => {
  it('writes gofmt-aligned structs with tags', () => {
    expect(jsonToGo(SAMPLE)).toBe(
      `type Root struct {
\tID        int64    \`json:"id"\`
\tFirstName string   \`json:"first-name"\`
\tScore     float64  \`json:"score"\`
\tType      string   \`json:"type"\`
\tTags      []string \`json:"tags"\`
\tUsers     []User   \`json:"users"\`
\tMixed     []any    \`json:"mixed"\`
\tMeta      Meta     \`json:"meta"\`
\tEmpty     []any    \`json:"empty"\`
\tGone      any      \`json:"gone"\`
}

type User struct {
\tID    int64   \`json:"id"\`
\tNick  *string \`json:"nick"\`
\tEmail *string \`json:"email,omitempty"\`
}

type Meta struct{}`,
    )
  })

  it('handles names Go cannot use as they are', () => {
    expect(jsonToGo('{"2fa": 1, "id": 1, "Id": {"x": null}, "a,b": 1, "": 2}'))
      .toBe(`type Root struct {
\tX2fa int64 \`json:"2fa"\`
\tID   int64 \`json:"id"\`
\tID2  ID    \`json:"Id"\`
\t// "a,b" cannot be a struct tag; decode it with a map.
\t// "" cannot be a struct tag; decode it with a map.
}

type ID struct {
\tX any \`json:"x"\`
}`)
    expect(jsonToGo('{"a,b": 1}')).toBe(
      'type Root struct {\n\t// "a,b" cannot be a struct tag; decode it with a map.\n}',
    )
    expect(jsonToGo('[{"a": 1}, {"b": [1]}]')).toBe(`type Root []RootItem

type RootItem struct {
\tA *int64  \`json:"a,omitempty"\`
\tB []int64 \`json:"b,omitempty"\`
}`)
    expect(jsonToGo('[null, 1]')).toBe('type Root []*int64')
  })
})

describe('jsonToRust', () => {
  it('writes Serde structs with renames', () => {
    expect(jsonToRust(SAMPLE)).toBe(`use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Root {
    pub id: i64,
    #[serde(rename = "first-name")]
    pub first_name: String,
    pub score: f64,
    pub r#type: String,
    pub tags: Vec<String>,
    pub users: Vec<User>,
    pub mixed: Vec<Value>,
    pub meta: Meta,
    pub empty: Vec<Value>,
    pub gone: Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct User {
    pub id: i64,
    pub nick: Option<String>,
    pub email: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Meta {}`)
    expect(jsonToRust('[1.5]')).toBe(
      'use serde::{Deserialize, Serialize};\n\npub type Root = Vec<f64>;',
    )
    expect(jsonToRust('{"a": [true, null]}')).toContain('pub a: Vec<Option<bool>>,')
  })
})

describe('jsonToKotlin', () => {
  it('writes serializable data classes', () => {
    expect(jsonToKotlin(SAMPLE)).toBe(`import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

@Serializable
data class Root(
    val id: Long,
    @SerialName("first-name")
    val firstName: String,
    val score: Double,
    val type: String,
    val tags: List<String>,
    val users: List<User>,
    val mixed: List<JsonElement>,
    val meta: Meta,
    val empty: List<JsonElement>,
    val gone: JsonElement,
)

@Serializable
data class User(
    val id: Long,
    val nick: String? = null,
    val email: String? = null,
)

@Serializable
class Meta`)
    expect(jsonToKotlin('{"in": true, "$x": 1, "_y": 2}'))
      .toBe(`import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class Root(
    val \`in\`: Boolean,
    @SerialName("\\$x")
    val x: Long,
    @SerialName("_y")
    val y: Long,
)`)
    expect(jsonToKotlin('"s"')).toBe(
      'import kotlinx.serialization.Serializable\n\ntypealias Root = String',
    )
  })
})

describe('jsonToPython', () => {
  it('writes dataclasses with optional fields last', () => {
    expect(jsonToPython(SAMPLE)).toBe(`from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Optional, Union


@dataclass
class User:
    id: int
    nick: Optional[str]
    email: Optional[str] = None


@dataclass
class Meta:
    pass


@dataclass
class Root:
    id: int
    first_name: str  # JSON key: "first-name"
    score: float
    type: str
    tags: list[str]
    users: list[User]
    mixed: list[Union[int, str]]
    meta: Meta
    empty: list[Any]
    gone: Any`)
    expect(jsonToPython('{"class": 1, "2fa": 2, "!": 3, "a": [{}], "b": [1]}')).toContain(
      '    class_: int  # JSON key: "class"\n    field_2fa: int  # JSON key: "2fa"\n    field: int  # JSON key: "!"',
    )
    expect(jsonToPython('[1, 2]')).toBe('from __future__ import annotations\n\n\nRoot = list[int]')
    expect(jsonToPython('[{"a": 1}, {"b": null}]')).toContain(
      '    a: Optional[int] = None\n    b: Any = None',
    )
  })
})

describe('jsonToPydantic', () => {
  it('writes models with aliases', () => {
    expect(jsonToPydantic('{"firstName": "Ada", "id": 1, "users": [{"x": 1}, {}]}'))
      .toBe(`from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


class User(BaseModel):
    x: Optional[int] = None


class Root(BaseModel):
    first_name: str = Field(alias="firstName")
    id: int
    users: list[User]`)
    expect(jsonToPydantic('[{"_id": 1}, {}]')).toBe(`from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


class RootItem(BaseModel):
    id: Optional[int] = Field(default=None, alias="_id")


Root = list[RootItem]`)
    expect(jsonToPydantic('{"a": 1}')).toBe(
      'from __future__ import annotations\n\nfrom pydantic import BaseModel\n\n\nclass Root(BaseModel):\n    a: int',
    )
  })
})

describe('jsonToSchema', () => {
  it('writes a 2020-12 schema with required fields', () => {
    expect(JSON.parse(jsonToSchema(SAMPLE))).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        id: { type: 'integer' },
        'first-name': { type: 'string' },
        score: { type: 'number' },
        type: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        users: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              nick: { type: ['string', 'null'] },
              email: { type: 'string' },
            },
            required: ['id', 'nick'],
          },
        },
        mixed: { type: 'array', items: { type: ['integer', 'string'] } },
        meta: { type: 'object', properties: {} },
        empty: { type: 'array' },
        gone: { type: 'null' },
      },
      required: [
        'id',
        'first-name',
        'score',
        'type',
        'tags',
        'users',
        'mixed',
        'meta',
        'empty',
        'gone',
      ],
    })
  })

  it('uses anyOf for unions with objects or arrays', () => {
    expect(JSON.parse(jsonToSchema('[1, [1], null]')).items).toEqual({
      anyOf: [{ type: 'integer' }, { type: 'array', items: { type: 'integer' } }, { type: 'null' }],
    })
    expect(JSON.parse(jsonToSchema('[1, "a", null]')).items).toEqual({
      type: ['integer', 'string', 'null'],
    })
  })
})
