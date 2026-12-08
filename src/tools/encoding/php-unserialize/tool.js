import { phpUnserialize } from '#lib/serialization/php-serialize.js'

export const inputLabel = 'Serialized PHP'
export const outputLabel = 'JSON'

export const run = (input) => JSON.stringify(phpUnserialize(input), null, 2)

export const examples = [
  {
    input: 'a:2:{s:1:"a";i:1;s:1:"b";a:1:{s:1:"x";N;}}',
    output: '{\n  "a": 1,\n  "b": {\n    "x": null\n  }\n}',
  },
  {
    input:
      'O:3:"Foo":3:{s:3:"pub";i:1;s:6:"\u0000*\u0000pro";s:1:"p";s:8:"\u0000Foo\u0000pri";a:2:{i:0;i:1;i:1;i:2;}}',
    output: '{\n  "__class": "Foo",\n  "pub": 1,\n  "pro": "p",\n  "pri": [\n    1,\n    2\n  ]\n}',
  },
  { input: 'E:11:"Suit:Hearts";', output: '{\n  "__enum": "Suit:Hearts"\n}' },
]

export const invalid = ['s:9:"abc";', 'x:1;', 'a:1:{i:0;']
