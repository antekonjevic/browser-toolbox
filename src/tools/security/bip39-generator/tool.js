import { BIP39_SIZES, entropyBytes, entropyToMnemonic, mnemonicToSeed } from '#lib/crypto/bip39.js'
import { toHex } from '#lib/crypto/hash.js'

export const outputLabel = 'Recovery phrase'

export const options = [
  {
    id: 'words',
    type: 'segmented',
    label: 'Words',
    data: BIP39_SIZES.map((size) => ({ value: String(size), label: String(size) })),
    default: '12',
  },
  { id: 'details', type: 'switch', label: 'Show the entropy and the seed', default: false },
  {
    id: 'passphrase',
    type: 'text',
    label: 'Passphrase for the seed',
    description: 'Optional: it changes the seed, not the words',
    default: '',
  },
]

export async function generate({ words, details, passphrase }, random) {
  const entropy = random.bytes(entropyBytes(Number(words)))
  const mnemonic = await entropyToMnemonic(entropy)
  if (!details) return mnemonic
  const seed = await mnemonicToSeed(mnemonic, passphrase)
  return `${mnemonic}\n\nEntropy: ${toHex(entropy)}\nSeed: ${toHex(seed)}`
}

const phrase = (count) => `[a-z]{3,8}(?: [a-z]{3,8}){${count - 1}}`

export const examples = [
  {
    options: { words: '12' },
    seed: 1,
    output: 'indicate margin exact science arch feel wrap buffalo fantasy very rigid welcome',
    pattern: new RegExp(`^${phrase(12)}$`),
  },
  {
    options: { words: '24' },
    seed: 2,
    output:
      'kangaroo adjust public surround jaguar run mirror retreat clump favorite flee between injury cost moral cereal inspire field toy cause chef rib brush portion',
    pattern: new RegExp(`^${phrase(24)}$`),
  },
  {
    options: { words: '15' },
    seed: 3,
    output:
      'change quit day chef cushion deer web expire earth suffer kitchen response action amateur member',
    pattern: new RegExp(`^${phrase(15)}$`),
  },
  {
    options: { words: '18' },
    seed: 4,
    output:
      'glory tag invite quick scale neither hollow movie crouch cheese yellow payment modify infant vanish similar frame never',
    pattern: new RegExp(`^${phrase(18)}$`),
  },
  {
    options: { words: '21' },
    seed: 5,
    output:
      'prefer deal strike hawk source grit forest snow forget daring tent sadness intact witness tail advice tool coast eight filter bunker',
    pattern: new RegExp(`^${phrase(21)}$`),
  },
  {
    options: { words: '12', details: true },
    seed: 1,
    output: [
      'indicate margin exact science arch feel wrap buffalo fantasy very rigid welcome',
      '',
      'Entropy: 72f0fd396070b0a9bf80ed531e5ee7fc',
      'Seed: ce12af3aff2692db403e8d609a30bdd23601e358e7ae258de94d83e8dd6604c026aad8ccdc626fba6032648a3d7c4afeb136b7bb4f6c40f1b862fbe6315099a1',
    ].join('\n'),
    pattern: new RegExp(`^${phrase(12)}\\n\\nEntropy: [0-9a-f]{32}\\nSeed: [0-9a-f]{128}$`),
  },
  {
    options: { words: '12', details: true, passphrase: 'TREZOR' },
    seed: 1,
    output: [
      'indicate margin exact science arch feel wrap buffalo fantasy very rigid welcome',
      '',
      'Entropy: 72f0fd396070b0a9bf80ed531e5ee7fc',
      'Seed: 7f74237f2956d76b3f1b0b4f568378d9f47b0e15c8ab629be2938897497a6d413ab932be45b42bb05be0a5b9b65f8192db77887d97f75e20bfbb1033a5711feb',
    ].join('\n'),
    pattern: new RegExp(`^${phrase(12)}\\n\\nEntropy: [0-9a-f]{32}\\nSeed: [0-9a-f]{128}$`),
  },
]

export const invalid = []
