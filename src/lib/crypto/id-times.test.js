import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import { SNOWFLAKE_EPOCHS, readObjectId, readSnowflake, readUuid } from './id-times.js'

// The example UUIDs of RFC 9562, all made on 22 February 2022 at 19:22:22 UTC.
const MOMENT = Date.UTC(2022, 1, 22, 19, 22, 22)

describe('readUuid', () => {
  it('reads the time of a version 1 UUID', () => {
    expect(readUuid('C232AB00-9414-11EC-B3C8-9F6BDECED846')).toEqual({
      uuid: 'c232ab00-9414-11ec-b3c8-9f6bdeced846',
      version: 1,
      made: 'time and the address of a network card',
      ms: MOMENT,
      clockSequence: 0x33c8,
      node: '9f:6b:de:ce:d8:46',
    })
  })

  it('reads the time of a version 6 UUID', () => {
    expect(readUuid('1EC9414C-232A-6B00-B3C8-9F6BDECED846')).toMatchObject({
      version: 6,
      ms: MOMENT,
      clockSequence: 0x33c8,
      node: '9f:6b:de:ce:d8:46',
    })
  })

  it('reads the time of a version 7 UUID', () => {
    expect(readUuid('017F22E2-79B0-7CC3-98C4-DC0C0C07398F')).toEqual({
      uuid: '017f22e2-79b0-7cc3-98c4-dc0c0c07398f',
      version: 7,
      made: 'Unix time, then random bits',
      ms: MOMENT,
    })
  })

  it('says what the other versions are made of, without a time', () => {
    const made = (uuid) => {
      const result = readUuid(uuid)
      expect(result).not.toHaveProperty('ms')
      return [result.version, result.made]
    }
    expect(made('000003e8-9414-21ec-b200-325096b39f47')).toEqual([2, 'DCE security, with a time'])
    expect(made('5df41881-3aed-3515-88a7-2f4a814cf09e')).toEqual([3, 'the MD5 hash of a name'])
    expect(made('919108f7-52d1-4320-9bac-f847db4148a8')).toEqual([4, 'random'])
    expect(made('2ed6657d-e927-568b-95e1-2665a8aea6a2')).toEqual([5, 'the SHA-1 hash of a name'])
    expect(made('2489e9ad-2ee2-8e00-8ec9-32d5f69181c0')).toEqual([8, 'custom'])
    expect(made('2489e9ad-2ee2-0e00-8ec9-32d5f69181c0')).toEqual([0, 'not a version in use'])
    expect(made('2489e9ad-2ee2-fe00-8ec9-32d5f69181c0')).toEqual([15, 'not a version in use'])
  })

  it('knows the nil and the max UUID', () => {
    expect(readUuid('00000000-0000-0000-0000-000000000000')).toEqual({
      uuid: '00000000-0000-0000-0000-000000000000',
      version: 0,
      made: 'the nil UUID',
    })
    expect(readUuid('FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF').made).toBe('the max UUID')
  })

  it('reads the other ways a UUID is written', () => {
    const uuid = '017f22e2-79b0-7cc3-98c4-dc0c0c07398f'
    for (const text of [
      `  ${uuid}\n`,
      uuid.toUpperCase(),
      uuid.replace(/-/g, ''),
      `{${uuid}}`,
      `urn:uuid:${uuid}`,
      `URN:UUID:${uuid}`,
    ])
      expect(readUuid(text).uuid).toBe(uuid)
  })

  it('refuses what is not a UUID', () => {
    for (const text of [
      '',
      'hello',
      '017f22e2-79b0-7cc3-98c4-dc0c0c07398',
      '017f22e2-79b0-7cc3-98c4-dc0c0c07398g',
    ])
      expect(() => readUuid(text)).toThrow(ToolError)
    expect(() => readUuid(' nope ')).toThrow('\u{201c}nope\u{201d} is not a UUID.')
  })
})

describe('readSnowflake', () => {
  it('splits an X ID', () => {
    expect(readSnowflake('1541815603606036480', SNOWFLAKE_EPOCHS.x)).toEqual({
      ms: Date.UTC(2022, 5, 28, 16, 7, 40, 105),
      // Machine 378 is 01011 11010 in bits.
      high: 11,
      low: 26,
      sequence: 0,
    })
  })

  it('splits a Discord ID', () => {
    expect(readSnowflake('175928847299117063', SNOWFLAKE_EPOCHS.discord)).toEqual({
      ms: Date.UTC(2016, 3, 30, 11, 18, 25, 796),
      high: 1,
      low: 0,
      sequence: 7,
    })
  })

  it('reads separators between the digits, and the ends of the range', () => {
    expect(readSnowflake(' 175,928,847,299,117,063 ', 0).sequence).toBe(7)
    expect(readSnowflake('175_928_847_299_117_063', 0).sequence).toBe(7)
    expect(() => readSnowflake('17592884729911,7063', 0)).toThrow(
      'A comma can only separate thousands',
    )
    expect(readSnowflake('0', 1000)).toEqual({ ms: 1000, high: 0, low: 0, sequence: 0 })
    expect(readSnowflake('18446744073709551615', 0)).toEqual({
      ms: 2 ** 42 - 1,
      high: 31,
      low: 31,
      sequence: 4095,
    })
  })

  it('refuses what is not a whole number of 64 bits', () => {
    for (const text of ['', 'abc', '-5', '1.5', '18446744073709551616', '9'.repeat(21)])
      expect(() => readSnowflake(text, 0)).toThrow(ToolError)
    expect(() => readSnowflake(' x ', 0)).toThrow('\u{201c}x\u{201d} is not a Snowflake ID.')
  })
})

describe('readObjectId', () => {
  it('splits an ObjectId', () => {
    expect(readObjectId('507f1f77bcf86cd799439011')).toEqual({
      seconds: Date.UTC(2012, 9, 17, 21, 13, 27) / 1000,
      random: 'bcf86cd799',
      counter: 0x439011,
    })
  })

  it('reads it in capitals and inside ObjectId()', () => {
    const expected = readObjectId('507f1f77bcf86cd799439011')
    for (const text of [
      ' 507F1F77BCF86CD799439011 ',
      'ObjectId("507f1f77bcf86cd799439011")',
      "ObjectId('507f1f77bcf86cd799439011')",
      'ObjectId( 507f1f77bcf86cd799439011 )',
    ])
      expect(readObjectId(text)).toEqual(expected)
  })

  it('refuses what is not an ObjectId', () => {
    for (const text of [
      '',
      '507f1f77bcf86cd79943901',
      '507f1f77bcf86cd7994390111',
      'z07f1f77bcf86cd799439011',
    ])
      expect(() => readObjectId(text)).toThrow(ToolError)
    expect(() => readObjectId(' no ')).toThrow('\u{201c}no\u{201d} is not an ObjectId.')
  })
})
