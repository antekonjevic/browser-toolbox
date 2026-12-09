// DKIM (RFC 6376): a key pair for signing mail, and the DNS record that
// publishes its public half.
import { bytesToBase64 } from '#lib/binary/base64.js'
import { writePem } from '#lib/crypto/keys.js'
import { isDomain } from '#lib/net/ip.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  {
    id: 'domain',
    type: 'text',
    label: 'Domain',
    default: '',
    placeholder: 'example.com',
    required: true,
  },
  {
    id: 'selector',
    type: 'text',
    label: 'Selector',
    description: 'A name for this key, such as mail or the year and month.',
    default: 'mail',
    required: true,
  },
  {
    id: 'bits',
    type: 'segmented',
    label: 'Key size',
    data: [
      { value: '2048', label: '2048 bits' },
      { value: '1024', label: '1024 bits' },
    ],
    default: '2048',
  },
]

/**
 * Makes an RSA key pair with the browser's own key generator. The public key
 * is Base64 as the record holds it; the private key is a PKCS #8 PEM file, as
 * mail servers read it.
 */
export async function generateKeyPair(bits) {
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: Number(bits),
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  )
  const exported = async (format, key) => new Uint8Array(await crypto.subtle.exportKey(format, key))
  return {
    publicKey: bytesToBase64(await exported('spki', pair.publicKey)),
    privateKey: writePem('PRIVATE KEY', await exported('pkcs8', pair.privateKey)),
  }
}

// A selector is one or more DNS labels: letters, digits and hyphens, joined by dots.
const SELECTOR = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/

/**
 * The TXT record for a public key: its name, its value, and the value cut
 * into quoted strings of at most 255 characters, the form that zone files and
 * some DNS hosts need for a value this long.
 */
export function dkimRecord({ domain, selector, publicKey }) {
  const host = domain.trim().toLowerCase().replace(/\.$/, '')
  if (!isDomain(host)) {
    throw new ToolError('The domain does not look right. It looks like example.com.')
  }
  const key = selector.trim().toLowerCase()
  if (!SELECTOR.test(key)) {
    throw new ToolError(
      'A selector is made of letters, digits and hyphens, such as mail or s2026. Dots may separate its parts.',
    )
  }
  const value = `v=DKIM1; k=rsa; p=${publicKey}`
  return {
    name: `${key}._domainkey.${host}`,
    value,
    quoted: value
      .match(/.{1,255}/g)
      .map((part) => `"${part}"`)
      .join(' '),
  }
}
