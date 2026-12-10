import { HASH_FORMAT_FIELD, hashTool } from '#lib/crypto/hash.js'

export const outputLabel = 'SHA-512 hash'

export const options = [HASH_FORMAT_FIELD]

// Empty text has a hash too, so it is computed rather than left blank.
export const runOnEmpty = true

export const run = hashTool('SHA-512')

// The examples of FIPS 180-2.
export const examples = [
  {
    input: 'abc',
    output:
      'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
  },
  {
    input:
      'abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu',
    output:
      '8e959b75dae313da8cf4f72814fc143f8f7779c6eb9f7fa17299aeadb6889018501d289e4900f7e4331b99dec4b5433ac7d329eeb6dd26545e96e55b874be909',
  },
  {
    input: '',
    output:
      'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
  },
  {
    input: 'abc',
    options: { format: 'base64' },
    output:
      '3a81oZNherrMQXNJriBBMRLm+k6JqX6iCp7u5ktV05ohkpkqJ0/BqDa6PCOj/uu9RU1EI2Q86A4qmslPpUyknw==',
  },
]
