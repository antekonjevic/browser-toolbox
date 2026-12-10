import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { parseBytes } from '#lib/binary/bytes.js'
import { BIP39_WORDS } from './bip39-words.js'
import { BIP39_SIZES, entropyBytes, entropyToMnemonic, mnemonicToSeed } from './bip39.js'
import { toHex } from './hash.js'

describe('the word list', () => {
  it('is the English list of BIP39, to the letter', () => {
    expect(BIP39_WORDS).toHaveLength(2048)
    const file = `${BIP39_WORDS.join('\n')}\n`
    expect(createHash('sha256').update(file).digest('hex')).toBe(
      '2f5eed53a4727b4bf8880d8f3f199efc90e58503646d9ff8eff3a2ed3b24dbda',
    )
  })

  it('is sorted, and no two words start with the same four letters', () => {
    expect([...BIP39_WORDS].sort()).toEqual(BIP39_WORDS)
    expect(new Set(BIP39_WORDS.map((word) => word.slice(0, 4))).size).toBe(2048)
  })
})

// The reference test vectors of BIP39 (passphrase "TREZOR").
const VECTORS = [
  [
    '00000000000000000000000000000000',
    'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
    'c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04',
  ],
  [
    '7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f',
    'legal winner thank year wave sausage worth useful legal winner thank yellow',
    '2e8905819b8723fe2c1d161860e5ee1830318dbf49a83bd451cfb8440c28bd6fa457fe1296106559a3c80937a1c1069be3a3a5bd381ee6260e8d9739fce1f607',
  ],
  [
    'ffffffffffffffffffffffffffffffff',
    'zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo wrong',
    'ac27495480225222079d7be181583751e86f571027b0497b5b5d11218e0a8a13332572917f0f8e5a589620c6f15b11c61dee327651a14c34e18231052e48c069',
  ],
  [
    '808080808080808080808080808080808080808080808080',
    'letter advice cage absurd amount doctor acoustic avoid letter advice cage absurd amount doctor acoustic avoid letter always',
    '107d7c02a5aa6f38c58083ff74f04c607c2d2c0ecc55501dadd72d025b751bc27fe913ffb796f841c49b1d33b610cf0e91d3aa239027f5e99fe4ce9e5088cd65',
  ],
  [
    '68a79eaca2324873eacc50cb9c6eca8cc68ea5d936f98787c60c7ebc74e6ce7c',
    'hamster diagram private dutch cause delay private meat slide toddler razor book happy fancy gospel tennis maple dilemma loan word shrug inflict delay length',
    '64c87cde7e12ecf6704ab95bb1408bef047c22db4cc7491c4271d170a1b213d20b385bc1588d9c7b38f1b39d415665b8a9030c9ec653d75e65f847d8fc1fc440',
  ],
  [
    'f585c11aec520db57dd353c69554b21a89b20fb0650966fa0a9d6f74fd989d8f',
    'void come effort suffer camp survey warrior heavy shoot primary clutch crush open amazing screen patrol group space point ten exist slush involve unfold',
    '01f5bced59dec48e362f2c45b5de68b9fd6c92c6634f44d6d40aab69056506f0e35524a518034ddc1192e1dacd32c1ed3eaa3c3b131c88ed8e7e54c49a5d0998',
  ],
]

describe('entropyToMnemonic', () => {
  it.each(VECTORS)('writes %s as words', async (entropy, mnemonic) => {
    expect(await entropyToMnemonic(parseBytes(entropy, 16))).toBe(mnemonic)
  })

  it('gives 3 words for every 4 bytes', async () => {
    for (const words of BIP39_SIZES) {
      const size = entropyBytes(words)
      const mnemonic = await entropyToMnemonic(new Uint8Array(size).fill(0x55))
      expect(mnemonic.split(' ')).toHaveLength(words)
    }
    expect(BIP39_SIZES.map(entropyBytes)).toEqual([16, 20, 24, 28, 32])
  })

  it.each([0, 4, 12, 15, 17, 36])('refuses %d bytes', async (size) => {
    await expect(entropyToMnemonic(new Uint8Array(size))).rejects.toThrow(
      'A phrase is made from 16, 20, 24, 28 or 32 random bytes.',
    )
  })
})

describe('mnemonicToSeed', () => {
  it.each(VECTORS)('%s: the seed with a passphrase', async (entropy, mnemonic, seed) => {
    expect(toHex(await mnemonicToSeed(mnemonic, 'TREZOR'))).toBe(seed)
  })

  it('gives the seed without a passphrase', async () => {
    // Known from many wallets: the all-zero phrase without a passphrase.
    expect(toHex(await mnemonicToSeed(VECTORS[0][1]))).toBe(
      '5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4',
    )
  })

  it('reads letters with marks the same however they are stored', async () => {
    const composed = await mnemonicToSeed(VECTORS[0][1], 'caf\u{e9}')
    const apart = await mnemonicToSeed(VECTORS[0][1], 'cafe\u{301}')
    expect(toHex(composed)).toBe(toHex(apart))
  })
})
