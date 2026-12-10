import { sshKeyPair } from '#lib/crypto/ssh-keys.js'

// The parts come with an empty line between them, and are shown in a box each.
export const outputLabels = ['Private key', 'Public key', 'Fingerprint']

export const options = [
  {
    id: 'type',
    type: 'select',
    label: 'Key type',
    data: [
      { value: 'ed25519', label: 'Ed25519 (recommended)' },
      { value: 'rsa-3072', label: 'RSA, 3072 bits' },
      { value: 'rsa-4096', label: 'RSA, 4096 bits' },
    ],
    default: 'ed25519',
  },
  {
    id: 'comment',
    type: 'text',
    label: 'Comment',
    description: 'A label at the end of the public key, such as you@laptop',
    default: '',
  },
]

export async function generate({ type, comment }, random) {
  const [kind, bits] = type.split('-')
  const pair = await sshKeyPair({ type: kind, bits: Number(bits), comment }, random)
  return [pair.privateKey, pair.publicKey, pair.fingerprint].join('\n\n')
}

const BLOCK = (lines) =>
  `-----BEGIN OPENSSH PRIVATE KEY-----\\n(?:[A-Za-z0-9+/]{70}\\n){${lines}}[A-Za-z0-9+/]+={0,2}\\n-----END OPENSSH PRIVATE KEY-----`
const FINGERPRINT = 'SHA256:[A-Za-z0-9+/]{43}'

// The examples say what shape the result has, not which key: no private key is written down here.
export const examples = [
  {
    options: { type: 'ed25519', comment: 'you@laptop' },
    seed: 1,
    pattern: new RegExp(
      `^${BLOCK('4,5')}\\n\\nssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI[A-Za-z0-9+/]{43} you@laptop\\n\\n${FINGERPRINT}$`,
    ),
  },
  {
    options: { type: 'ed25519' },
    seed: 2,
    pattern: new RegExp(`^${BLOCK('4,5')}\\n\\nssh-ed25519 [A-Za-z0-9+/]{68}\\n\\n${FINGERPRINT}$`),
  },
  {
    options: { type: 'rsa-3072', comment: 'deploy' },
    seed: 3,
    pattern: new RegExp(
      `^${BLOCK('35,38')}\\n\\nssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQ[A-Za-z0-9+/]+={0,2} deploy\\n\\n${FINGERPRINT}$`,
    ),
  },
]

export const invalid = []
