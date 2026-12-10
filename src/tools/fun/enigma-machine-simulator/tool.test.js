import { describe, expect, it } from 'vitest'
import { defaultValues } from '#toolkit/fields.js'
import { build, encipher, fields, readPlugboard, readSettings } from './tool.js'

const defaults = defaultValues(fields)
const type = (message, values) => build({ ...defaults, ...values, message })
const NAMES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']

describe('enigma machine simulator', () => {
  it('gives the well-known first letters of an untouched machine', () => {
    expect(type('AAAAA')).toBe('BDZGO')
  })

  it('reads a message of Operation Barbarossa, 1941', () => {
    const settings = {
      left: 'II',
      middle: 'IV',
      right: 'V',
      rings: '02 21 12',
      positions: 'BLA',
      plugboard: 'AV BS CG DL FU HZ IN KM OW RX',
      groups: true,
    }
    const message =
      'EDPUD NRGYS ZRCXN UYTPO MRMBO FKTBZ REZKM LXLVE FGUEY SIOZV EQMIK UBPMM YLKLT TDEIS MDICA GYKUA CTCDO MOHWX MUUIA UBSTS LRNBZ SZWNR FXWFY SSXJZ VIJHI DISHP RKLKA YUPAD TXQSP INQMA TLPIF SVKDA SCTAC DPBOP VHJK'
    expect(type(message, settings)).toBe(
      'AUFKL XABTE ILUNG XVONX KURTI NOWAX KURTI NOWAX NORDW ESTLX SEBEZ XSEBE ZXUAF FLIEG ERSTR ASZER IQTUN GXDUB ROWKI XDUBR OWKIX OPOTS CHKAX OPOTS CHKAX UMXEI NSAQT DREIN ULLXU HRANG ETRET ENXAN GRIFF XINFX RGTX',
    )
  })

  it('steps the middle rotor twice in a row (the double step)', () => {
    const machine = {
      rotors: ['I', 'II', 'III'],
      reflector: 'B',
      rings: [0, 0, 0],
      plugs: readPlugboard(''),
    }
    const after = (keys) =>
      encipher('A'.repeat(keys), { ...machine, positions: readSettings('ADU') }).positions
    expect([1, 2, 3, 4].map(after)).toEqual(['ADV', 'AEW', 'BFX', 'BFY'])
  })

  it('is its own inverse with every rotor and reflector, and never keeps a letter', () => {
    const message = 'THEQUICKBROWNFOXJUMPSOVERTHELAZYDOG'.repeat(30)
    for (const [i, name] of NAMES.entries()) {
      for (const reflector of ['A', 'B', 'C']) {
        const settings = {
          left: name,
          middle: NAMES[(i + 1) % 8],
          right: NAMES[(i + 2) % 8],
          reflector,
          rings: 'XMV',
          positions: 'QEV',
          plugboard: 'AB CD EF GH IJ KL MN OP QR ST UV WX YZ',
        }
        const secret = type(message, settings)
        expect(type(secret, settings)).toBe(message)
        expect([...secret].some((letter, at) => letter === message[at])).toBe(false)
      }
    }
  })

  it('leaves everything but A to Z alone, and does not step for it', () => {
    expect(type('a a-a!a ä a')).toBe('B D-Z!G ä O')
    expect(type('12 – 34', { groups: true })).toBe('')
  })

  it('reads wheel settings as letters or as numbers', () => {
    expect(readSettings('b u l')).toEqual([1, 20, 11])
    expect(readSettings('02-21-12')).toEqual([1, 20, 11])
    expect(readSettings(' 1, 26, 3 ')).toEqual([0, 25, 2])
    for (const text of ['', 'ABCD', '0 1 2', '1 2 27', '1 2', 'A 1 2']) {
      expect(() => readSettings(text, 'The ring settings')).toThrow(/^The ring settings are three/)
    }
  })
})
