import { bytesToBase64 } from '#lib/binary/base64.js'
import { randomString } from '#lib/crypto/ids.js'
import { digestText } from '#lib/crypto/hash.js'

export const outputLabel = 'Verifier and challenge'

export const options = [
  {
    id: 'length',
    type: 'number',
    label: 'Verifier length',
    default: 64,
    min: 43,
    max: 128,
    integer: true,
  },
]

// The "unreserved" characters a code verifier may use (RFC 7636, section 4.1).
const UNRESERVED = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'

/** The S256 challenge: the SHA-256 of the verifier, as unpadded base64url. */
export const challengeFor = async (verifier) =>
  bytesToBase64(await digestText('SHA-256', verifier), { urlSafe: true })

export async function generate({ length }, random) {
  const verifier = randomString(random, UNRESERVED, length)
  return [
    `code_verifier: ${verifier}`,
    `code_challenge: ${await challengeFor(verifier)}`,
    'code_challenge_method: S256',
  ].join('\n')
}

export const examples = [
  {
    options: { length: 64 },
    seed: 1,
    output:
      'code_verifier: lH.Q4~qtM_Qc1YG5gCWfc.2vcSSW.QkiQ4Z_DaxxQ_2uCIcUBAGktO9Sq_wtV1ih\ncode_challenge: KpoCrHUKSk5lcRhQcXCCIU-NYAAuQ8fqhDNkyaRCQ78\ncode_challenge_method: S256',
    pattern: /^code_verifier: [\w.~-]{64}\ncode_challenge: [\w-]{43}\ncode_challenge_method: S256$/,
  },
  {
    options: { length: 43 },
    seed: 2,
    output:
      'code_verifier: YM4M5G_~VH7ex0Z_TVTuhwg~7-9SZ61a2.AZAwNqt0e\ncode_challenge: Opn7pz1CNtGyjcehh2UnCDczgh6VDqSl5-4rJIPg1Dg\ncode_challenge_method: S256',
    pattern: /^code_verifier: [\w.~-]{43}\ncode_challenge: [\w-]{43}\n/,
  },
]
