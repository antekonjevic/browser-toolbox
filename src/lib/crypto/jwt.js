// Reading JSON Web Tokens (RFC 7519) signed as JWS compact serialization:
// three base64url parts, header.payload.signature.
import { base64ToBytes } from '#lib/binary/base64.js'
import { ToolError } from '#toolkit/tool-error.js'

function decodePart(part, name) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(base64ToBytes(part))
  } catch {
    throw new ToolError(`The ${name} is not valid base64url text.`)
  }
}

/**
 * Splits and decodes a token. A leading "Bearer " is ignored. The payload is
 * parsed JSON, or null when it is not JSON (`payloadText` has it as text).
 * The signature is returned as it is: checking it needs the key.
 */
export function decodeJwt(input) {
  const parts = input
    .trim()
    .replace(/^Bearer\s+/i, '')
    .split('.')
  if (parts.length === 5) {
    throw new ToolError('This is an encrypted token (JWE): it cannot be read without the key.')
  }
  if (parts.length !== 3) {
    throw new ToolError(`A JWT has three parts separated by dots; this has ${parts.length}.`)
  }
  if (!parts.every((part) => /^[\w-]*$/.test(part))) {
    throw new ToolError('A JWT may only contain letters, digits, - and _ between its dots.')
  }
  let header
  try {
    header = JSON.parse(decodePart(parts[0], 'header'))
  } catch (error) {
    if (error instanceof ToolError) throw error
  }
  if (typeof header !== 'object' || header === null || Array.isArray(header)) {
    throw new ToolError('The header is not a JSON object.')
  }
  const payloadText = decodePart(parts[1], 'payload')
  let payload = null
  try {
    payload = JSON.parse(payloadText)
  } catch {
    // Not JSON: a JWS may carry any payload.
  }
  return { header, payload, payloadText, signature: parts[2] }
}
