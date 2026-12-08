import { describe, expect, it } from 'vitest'
import {
  BASE58,
  BASE62,
  decodeAscii85,
  decodeBase32,
  decodeBase45,
  decodeBase92,
  decodeBaseX,
  decodeZ85,
  encodeAscii85,
  encodeBase32,
  encodeBase45,
  encodeBase92,
  encodeBaseX,
  encodeZ85,
} from './basen.js'
import { ToolError } from '#toolkit/tool-error.js'

const fromHex = (hex) => Uint8Array.from(hex.match(/../g) ?? [], (byte) => parseInt(byte, 16))
const text = (string) => new TextEncoder().encode(string)

// Expected values from Python's base64 module (Base32, Ascii85) and from
// independent Python versions of the Base62 and Base92 rules.
const base32 = [
  ['', ''],
  ['66', 'MY======'],
  ['666f', 'MZXQ===='],
  ['666f6f', 'MZXW6==='],
  ['666f6f62', 'MZXW6YQ='],
  ['666f6f6261', 'MZXW6YTB'],
  ['666f6f626172', 'MZXW6YTBOI======'],
  ['000001ff', 'AAAAD7Y='],
  ['48656c6c6f2c20e4b896e7958c20f09f918d', 'JBSWY3DPFQQOJOEW46KYYIHQT6IY2==='],
  [
    '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff',
    'AAAQEAYEAUDAOCAJBIFQYDIOB4IBCEQTCQKRMFYYDENBWHA5DYPSAIJCEMSCKJRHFAUSUKZMFUXC6MBRGIZTINJWG44DSOR3HQ6T4P2AIFBEGRCFIZDUQSKKJNGE2TSPKBIVEU2UKVLFOWCZLJNVYXK6L5QGCYTDMRSWMZ3INFVGW3DNNZXXA4LSON2HK5TXPB4XU634PV7H7AEBQKBYJBMGQ6EITCULRSGY5D4QSGJJHFEVS2LZRGM2TOOJ3HU7UCQ2FI5EUWTKPKFJVKV2ZLNOV6YLDMVTWS23NN5YXG5LXPF5X274BQOCYPCMLRWHZDE4VS6MZXHM7UGR2LJ5JVOW27MNTWW33TO55X7A4HROHZHF43T6R2PK5PWO33XP6DY7F47U6X3PP6HZ7L57Z7P674======',
  ],
]
const ascii85 = [
  ['', ''],
  ['66', 'Ac'],
  ['666f', 'Ao@'],
  ['666f6f', 'AoDS'],
  ['666f6f62', 'AoDTs'],
  ['666f6f6261', 'AoDTs@/'],
  ['666f6f626172', 'AoDTs@<)'],
  ['000001ff', '!!!\'"'],
  ['48656c6c6f2c20e4b896e7958c20f09f918d', '87cURD_*$l\\<c<CN$.V^Oc9'],
  [
    '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff',
    '!!*-\'"9eu7#RLhG$k3[W&.oNg\'GVB"(`=52*$$(B+<_pR,UFcb-n-Vr/1iJ-0JP==1c70M3&s#]4?Ykm5X@_(6q\'R884cEH9MJ8X:f1+h<)lt#=BSg3>[:ZC?t!MSA7]@cBPD3sCi+\'.E,fo>FEMbNG^4U^I!pHnJ:W<)KS>/9Ll%"IN/`jYOHG]iPa.Q$R$jD4S=Q7DTV8*TUnsrdW2ZetXKAY/Yd(L?[\'d?O\\@K2_]Y2%o^qmn*`5Ta:aN;TJbg"GZd*^:jeCE.%f\\,!5gtgiEi8N\\UjQ5OekiqBum-X60nF?)@o_%qPq"ad`r;HWp',
  ],
  ['00000000616263', 'z@:E^'],
]
const base62 = [
  ['', ''],
  ['66', '1e'],
  ['666f', '6ox'],
  ['666f6f', 'SAPP'],
  ['666f6f62', '1sIyuo'],
  ['666f6f6261', '7kENWa1'],
  ['666f6f626172', 'VytN8Wjy'],
  ['000001ff', '008F'],
  ['48656c6c6f2c20e4b896e7958c20f09f918d', 'bZ2nwVoc3v0FlkTaQzSr3hzZ'],
  [
    '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff',
    '035wZm1edb9RUsMkV3aMFxHKByy8J2aM5Kr1OxrO0hmOBbl8MqLURltuvCSdUydttr0kDH5LJyur4aKPuwfsxqZ0ALf45zQuWteH7IF5ycqRE5mYv5s3iwmE6MyKUHdhAqHAteHCSgmXkPbhxydluUJPsZdhmc8Jfpx2AkFATFLIY11c84EiU86slyiE7aaeBzQEW1rGH2yjb3RyCOFrD2Ol1CAAmSSHZ9VfBmJbqeWev8Awd6QrqF8nDpJQ7IKKxLq81bRPQzxDdy5sebVIHOCAVxlF0dnpB8oNC2rq2h7Z02P679dGKSlV8bWd13mxeGjbVg7L5nxLrZKqRzdn27z',
  ],
]
const base92 = [
  ['', '~'],
  ['66', 'Er'],
  ['666f', 'F#Z'],
  ['666f6f', 'F#v]'],
  ['666f6f62', 'F#v^D'],
  ['666f6f6261', 'F#v^RBB'],
  ['666f6f626172', "F#v^RBd'"],
  ['000001ff', '!!!)b'],
  ['48656c6c6f2c20e4b896e7958c20f09f918d', ";K_$aOVi'$IkdC^Z-W)#:aB"],
  [
    '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f505152535455565758595a5b5c5d5e5f606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeafb0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff',
    "!!-A&8!sCv']9EA)&Wg28XR33?0nQ%fk+2D}Jz'M!e:!ib0N/i#l]>Vim0C3&?U44B\\\\p_,'[ULC={zv8y;L(![CJ{USU[DY=Ru=:C0]:D^dn;j?B-S,Ld_z)jhu*v4#Fd1w_)57t5r)BUXeK=khrIeScZ{9Z6#HOtIW)i9nR%)GrrH.TN(F<-j.AJ2X/OmpY(b7NN>H0p;iG07S]^@&aond{;Dy^l\\9c8yst4C!jaN-wL&ygoWc+Rs>Y*W>4*K^lI6Q=tGXHOaNKfqDq#pBP8wu7uj^dF;(uYN1cYL3'>so|&_jz4,|uz|Nqf|?",
  ],
]

// Bitcoin Core's test vectors (src/test/data/base58_encode_decode.json).
const base58 = [
  ['', ''],
  ['61', '2g'],
  ['626262', 'a3gV'],
  ['636363', 'aPEr'],
  ['73696d706c792061206c6f6e6720737472696e67', '2cFupjhnEsSn59qHXstmK2ffpLv2'],
  ['00eb15231dfceb60925886b67d065299925915aeb172c06647', '1NS17iag9jJgTHD1VXjvLCEnZuQ3rJDE9L'],
  ['516b6fcd0f', 'ABnLTmg'],
  ['bf4f89001e670274dd', '3SEo3LWLoPntC'],
  ['572e4794', '3EFU7m'],
  ['ecac89cad93923c02321', 'EJDM8drfXA6uyA'],
  ['10c8511e', 'Rt5zm'],
  ['00000000000000000000', '1111111111'],
]

describe.each([
  ['Base32', base32, encodeBase32, decodeBase32],
  ['Ascii85', ascii85, encodeAscii85, decodeAscii85],
  ['Base58', base58, (b) => encodeBaseX(b, BASE58), (t) => decodeBaseX(t, BASE58, 'Base58')],
  ['Base62', base62, (b) => encodeBaseX(b, BASE62), (t) => decodeBaseX(t, BASE62, 'Base62')],
  ['Base92', base92, encodeBase92, decodeBase92],
])('%s vectors', (_, vectors, encode, decode) => {
  it.each(vectors)('%s ↔ %s', (hex, encoded) => {
    expect(encode(fromHex(hex))).toBe(encoded)
    expect(decode(encoded)).toEqual(fromHex(hex))
  })
})

describe('Base32', () => {
  it('can leave out padding, and reads lowercase without it', () => {
    expect(encodeBase32(text('f'), { padding: false })).toBe('MY')
    expect(decodeBase32('mzxw6\n')).toEqual(text('foo'))
  })

  it.each(['M', 'MZX', 'MZXW6Y', 'MZ1Q'])('rejects %j', (bad) => {
    expect(() => decodeBase32(bad)).toThrow(ToolError)
  })
})

describe('Base45 (RFC 9285 examples)', () => {
  it.each([
    ['AB', 'BB8'],
    ['Hello!!', '%69 VD92EX0'],
    ['base-45', 'UJCLQE7W581'],
    ['ietf!', 'QED8WEX0'],
  ])('%s ↔ %s', (plain, encoded) => {
    expect(encodeBase45(text(plain))).toBe(encoded)
    expect(decodeBase45(encoded)).toEqual(text(plain))
  })

  it.each(['GGW', 'ZZZ', 'ZZ', 'A', 'a1'])('rejects %j', (bad) => {
    expect(() => decodeBase45(bad)).toThrow(ToolError)
  })
})

describe('Base58 and Base62', () => {
  it('refuse input too long to convert quickly', () => {
    expect(() => encodeBaseX(new Uint8Array(10_001), BASE58)).toThrow(
      'Base58 is meant for short data such as keys and IDs; this tool takes up to 10,000 bytes, and this is 10,001.',
    )
    expect(() => decodeBaseX('a'.repeat(10_001), BASE62, 'Base62')).toThrow(/10,000 characters/)
    expect(encodeBaseX(new Uint8Array(10_000).fill(1), BASE62)).toBeTruthy()
  })

  it('rejects characters outside the alphabet', () => {
    expect(() => decodeBaseX('0OIl', BASE58, 'Base58')).toThrow('“0” is not a Base58 character.')
    expect(() => decodeBaseX('ab-', BASE62, 'Base62')).toThrow(ToolError)
  })
})

describe('Ascii85', () => {
  it('adds and accepts delimiters', () => {
    expect(encodeAscii85(text('Man '), { delimiters: true })).toBe('<~9jqo^~>')
    expect(decodeAscii85('<~9jqo^~>')).toEqual(text('Man '))
  })

  it.each(['9jqo^9', 'v', 'uuuuu'])('rejects %j', (bad) => {
    expect(() => decodeAscii85(bad)).toThrow(ToolError)
  })
})

describe('Z85 (ZeroMQ spec example)', () => {
  const bytes = fromHex('864fd26fb559f75b')
  it('encodes and decodes', () => {
    expect(encodeZ85(bytes)).toBe('HelloWorld')
    expect(decodeZ85('HelloWorld')).toEqual(bytes)
  })

  it.each([
    [() => encodeZ85(text('abc'))],
    [() => decodeZ85('Hell')],
    [() => decodeZ85('Hell~')],
    [() => decodeZ85('#####')],
  ])('rejects bad input %#', (run) => {
    expect(run).toThrow(ToolError)
  })
})

describe('Base92', () => {
  it('matches the reference example', () => {
    expect(encodeBase92(text('hello world'))).toBe('Fc_$aOTdKnsM*k')
  })

  it.each(['"!', '}}', '!!}', 'ab c'])('rejects %j', (bad) => {
    expect(() => decodeBase92(bad)).toThrow(ToolError)
  })
})
