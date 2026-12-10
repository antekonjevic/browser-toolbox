import { describe, expect, it } from 'vitest'
import { BLOCKS, GROUPS, RULES, findSensitive, redactText } from './redact.js'

const label = (text, groups) => redactText(text, { style: 'label', groups })
/** What is found in a text, as [kind, the text it covers]. */
const found = (text, groups) =>
  findSensitive(text, groups).map(({ start, end, kind }) => [kind, text.slice(start, end)])

describe('contact details', () => {
  it('finds email addresses and nothing around them', () => {
    expect(found('Write to jane.doe+news@mail.example.co.uk, or <bob@example.org>.')).toEqual([
      ['EMAIL', 'jane.doe+news@mail.example.co.uk'],
      ['EMAIL', 'bob@example.org'],
    ])
    expect(found('not@an address, nor a@b, nor @handle')).toEqual([])
  })

  it('finds phone numbers written the way people write them', () => {
    expect(
      found('Call +1 (415) 555-0132, 020 7946 0958, +4915112345678 or 06.12.34.56.78.'),
    ).toEqual([
      ['PHONE', '+1 (415) 555-0132'],
      ['PHONE', '020 7946 0958'],
      ['PHONE', '+4915112345678'],
      ['PHONE', '06.12.34.56.78'],
    ])
    expect(
      found('(555) 123-4567 and 555.123.4567, 555-0132 or 1-800-555-0199; 030/1234567'),
    ).toEqual([
      ['PHONE', '(555) 123-4567'],
      ['PHONE', '555.123.4567'],
      ['PHONE', '555-0132'],
      ['PHONE', '1-800-555-0199'],
      ['PHONE', '030/1234567'],
    ])
    // A bracket of the sentence is no part of the number; one of the number is.
    expect(found('(call +385 91 555 0132) or +44 (0)20 7946 0958')).toEqual([
      ['PHONE', '+385 91 555 0132'],
      ['PHONE', '+44 (0)20 7946 0958'],
    ])
  })

  it('takes any number for a phone number after a word that says so', () => {
    expect(
      found('Tel. 5550132, mobile: 91 555 0132; Phone 612 345 678, phone number: 20 7946 0000'),
    ).toEqual([
      ['PHONE', '5550132'],
      ['PHONE', '91 555 0132'],
      ['PHONE', '612 345 678'],
      ['PHONE', '20 7946 0000'],
    ])
    expect(found('Fax 020 7946, cell 555')).toEqual([['PHONE', '020 7946']])
    expect(found('the phone was sold for 1250000 on the 12th')).toEqual([])
  })

  it('leaves numbers alone that only look like phone numbers', () => {
    for (const text of [
      'order 1234567890',
      'at 2026-12-10 08:17:54',
      'on 10/12/2026 at 9',
      'on 01/02/2026 at 10:30',
      'on 01-02-2026 03:04',
      'on 10.12.2026',
      'pi is 3.14159265',
      'from 2019-2024',
      'ports 8080-8081',
      'version 10.0.19045.1',
      'mask 255.255.255',
      'only 555-013',
      'only 020 7946',
      'far too long: 1234 5678 9012 3456 7890',
      'too long: +1234 5678 9012 3456 7890',
      'part A12-3456-7890B',
      'book 0-553-21311-3',
      'color 255 136 0',
      'box 0 0 117 80',
      'row 4 8 15 16 23 42',
      'bytes 01 02 00 00',
      'bytes 30 80 02 01 01 00 00',
      'ratio 506752 / 1228815',
      'sum 32767.5 - 1',
      'list 10 40 60 60 60',
    ]) {
      expect(found(text), text).toEqual([])
    }
  })
})

describe('numbers', () => {
  it('finds card numbers that pass their check, alone or in groups', () => {
    expect(
      found('Visa 4111 1111 1111 1111, Amex 3782-822463-10005, and 5555555555554444.'),
    ).toEqual([
      ['CARD_NUMBER', '4111 1111 1111 1111'],
      ['CARD_NUMBER', '3782-822463-10005'],
      ['CARD_NUMBER', '5555555555554444'],
    ])
    // One digit off, a number that starts as no card does, and a part of a longer number.
    expect(found('4111 1111 1111 1112', ['numbers'])).toEqual([])
    // Groups that are no card: a barcode, too few digits, too many.
    expect(found('5 901234 123457', ['numbers'])).toEqual([])
    expect(found('4111 11 11', ['numbers'])).toEqual([])
    expect(found('4111 111111 111111 111111', ['numbers'])).toEqual([])
    expect(found('1111111111111117', ['numbers'])).toEqual([])
    expect(found('94111111111111111', ['numbers'])).toEqual([])
    expect(found('4111111111111111222222', ['numbers'])).toEqual([])
  })

  it('finds IBANs in one piece and in groups, by their check digits', () => {
    expect(
      found('Pay to DE89 3704 0044 0532 0130 00 AND to GB82WEST12345698765432 today.'),
    ).toEqual([
      ['IBAN', 'DE89 3704 0044 0532 0130 00'],
      ['IBAN', 'GB82WEST12345698765432'],
    ])
    expect(found('NO93 8601 1117 947 OK')).toEqual([['IBAN', 'NO93 8601 1117 947']])
    expect(found('GB82 WEST 1234 5698 7654 33', ['numbers'])).toEqual([])
    expect(found('GB82WEST12345698765433 and AB12 CDEF GHIJ', ['numbers'])).toEqual([])
  })

  it('finds US social security numbers, but not the ones never given out', () => {
    expect(found('SSN 078-05-1120.')).toEqual([['SSN', '078-05-1120']])
    for (const number of [
      '000-12-3456',
      '666-12-3456',
      '900-12-3456',
      '123-00-4567',
      '123-45-0000',
    ]) {
      expect(found(number, ['numbers']), number).toEqual([])
    }
    expect(found('1078-05-1120 and 078-05-1120-9', ['numbers'])).toEqual([])
  })
})

describe('network addresses', () => {
  it('finds IPv4 and IPv6 addresses that are valid', () => {
    expect(found('from 203.0.113.42 to 2001:db8::8a2e:370:7334, ::1 and fe80::1.')).toEqual([
      ['IP_ADDRESS', '203.0.113.42'],
      ['IP_ADDRESS', '2001:db8::8a2e:370:7334'],
      ['IP_ADDRESS', '::1'],
      ['IP_ADDRESS', 'fe80::1'],
    ])
    expect(found('::ffff:192.0.2.1')).toEqual([['IP_ADDRESS', '::ffff:192.0.2.1']])
    expect(found('up to fe80:: it is')).toEqual([['IP_ADDRESS', 'fe80::']])
    for (const text of [
      'at 12:30:45',
      '999.1.1.1',
      '1.2.3',
      '1.2.3.4.5',
      'std::vector',
      'a :: b',
    ]) {
      expect(found(text), text).toEqual([])
    }
  })

  it('finds MAC addresses', () => {
    expect(found('eth0 00:1A:2B:3C:4D:5E, wlan0 aa-bb-cc-dd-ee-ff')).toEqual([
      ['MAC_ADDRESS', '00:1A:2B:3C:4D:5E'],
      ['MAC_ADDRESS', 'aa-bb-cc-dd-ee-ff'],
    ])
    expect(found('00:1A:2B:3C:4D and 00:1A-2B:3C:4D:5E', ['network'])).toEqual([])
  })
})

describe('secrets', () => {
  it('covers a private key from its first line to its last, or to the end of the text', () => {
    const key = '-----BEGIN RSA PRIVATE KEY-----\nMIIEow\nIBAAKC\n-----END RSA PRIVATE KEY-----'
    expect(label(`before\n${key}\nafter`)).toBe('before\n[PRIVATE_KEY]\nafter')
    expect(label('x -----BEGIN PRIVATE KEY-----\nMIIEvQ')).toBe('x [PRIVATE_KEY]')
    expect(label('-----BEGIN PUBLIC KEY-----\nMIIB\n-----END PUBLIC KEY-----')).toContain('MIIB')
  })

  it('covers the name and password in an address', () => {
    expect(label('DATABASE_URL=postgres://app:s3cr3t@db.internal:5432/shop')).toBe(
      'DATABASE_URL=postgres://[CREDENTIALS]@db.internal:5432/shop',
    )
    expect(label('see https://example.com/a:b@c and mailto:me')).toBe(
      'see https://example.com/a:b@c and mailto:me',
    )
  })

  it('covers tokens: JSON Web Tokens and what follows Bearer or Basic', () => {
    expect(label('jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.c2lnbmF0dXJl ok')).toBe(
      'jwt [TOKEN] ok',
    )
    expect(
      label('Authorization: Bearer abc.def-ghi_jkl123\nAuthorization: Basic dXNlcjpwYXNz'),
    ).toBe('Authorization: Bearer [TOKEN]\nAuthorization: Basic [TOKEN]')
    expect(label('Basic QWxhZGRpbjpvcGVu')).toBe('Basic [TOKEN]')
    // Words after Bearer or Basic are no token.
    for (const text of [
      'a bearer of news, and Basic income',
      'Basic authentication and Basic Authorization',
      'Bearer tokens-are-fun, bearer TOKENHERE',
      'Bearer --no-alpn',
    ]) {
      expect(label(text), text).toBe(text)
    }
  })

  it('covers keys by the prefix their issuer gives them', () => {
    for (const key of [
      'AKIAIOSFODNN7EXAMPLE',
      'ghp_0123456789abcdefghijABCDEFGHIJ012345',
      'github_pat_11ABCDEFG0123456789_abcdefghij',
      'xoxb-123456789012-abcdefGHIJKL',
      'sk_live_0123456789abcdefGHIJ',
      'AIzaSyA-0123456789abcdefghijklmnopqrstu',
      'sk-proj-0123456789abcdefghijklmn',
    ]) {
      expect(label(`key ${key} end`), key).toBe('key [API_KEY] end')
    }
    expect(label('risk-assessment-of-the-whole-project and AKIA123')).toBe(
      'risk-assessment-of-the-whole-project and AKIA123',
    )
  })

  it('covers what is kept under a name such as password or api_key', () => {
    expect(label('password = "hunter2 forever"; db_passwd=abc123, API-KEY: \'k 1\'')).toBe(
      'password = "[SECRET]"; db_passwd=[SECRET], API-KEY: \'[SECRET]\'',
    )
    expect(label('{"client_secret": "s3cr3t", "user": "ann"}')).toBe(
      '{"client_secret": "[SECRET]", "user": "ann"}',
    )
    expect(label('token: 99887766554433 and refresh_token=abc')).toBe(
      'token: [SECRET] and refresh_token=[SECRET]',
    )
    // A count of tokens is no secret, and a password is spoken of more often than given.
    expect(label('max_tokens=1024, token: 512, tokens: abc')).toBe(
      'max_tokens=1024, token: 512, tokens: abc',
    )
    expect(label('Enter your password to go on. The secret is safe.')).toBe(
      'Enter your password to go on. The secret is safe.',
    )
    expect(label('pwd=1234')).toBe('pwd=[SECRET]')
    expect(label("'password' => 'abc', secret => xyz")).toBe(
      "'password' => '[SECRET]', secret => [SECRET]",
    )
  })

  it('leaves what a program writes after such a name', () => {
    for (const text of [
      'password = this.peek()',
      'const token = readToken(input)',
      'if (token == other) return',
      'secret: null, password: undefined, api_key = None',
      'token = new Token()',
      'api_key=<your key>',
      'password={{ vault_password }}',
      'pwd=${DB_PWD} secret=$(cat key)',
      'credentials: [a, b]',
    ]) {
      expect(label(text), text).toBe(text)
    }
    // In quotes it is a value, whatever it looks like.
    expect(label('password = "null"')).toBe('password = "[SECRET]"')
  })
})

describe('findSensitive', () => {
  it('gives each stretch to the first rule that finds it, in the order of the text', () => {
    const text = 'api_key=sk-0123456789abcdefghijklmn mail a@b.io ip 10.0.0.1'
    expect(found(text)).toEqual([
      ['API_KEY', 'sk-0123456789abcdefghijklmn'],
      ['EMAIL', 'a@b.io'],
      ['IP_ADDRESS', '10.0.0.1'],
    ])
    const spans = findSensitive(text)
    for (let i = 1; i < spans.length; i++)
      expect(spans[i].start).toBeGreaterThanOrEqual(spans[i - 1].end)
  })

  it('looks only for the groups it is asked for', () => {
    const text = 'a@b.io 10.0.0.1 4111111111111111 password=x'
    expect(found(text, ['contact'])).toEqual([['EMAIL', 'a@b.io']])
    expect(found(text, ['network'])).toEqual([['IP_ADDRESS', '10.0.0.1']])
    expect(found(text, ['numbers'])).toEqual([['CARD_NUMBER', '4111111111111111']])
    expect(found(text, ['secrets'])).toEqual([['SECRET', 'x']])
    expect(found(text, [])).toEqual([])
    expect(found('', GROUPS)).toEqual([])
    expect(new Set(RULES.map((rule) => rule.group))).toEqual(new Set(GROUPS))
  })
})

describe('redactText', () => {
  const text = 'ann@x.io wrote to bob@x.io, then ann@x.io called +1 415 555 0132.'

  it('numbers what it replaces, with the same number for the same value', () => {
    expect(redactText(text)).toBe('[EMAIL_1] wrote to [EMAIL_2], then [EMAIL_1] called [PHONE_1].')
  })

  it('writes a plain label, or blocks that hide the length', () => {
    expect(redactText(text, { style: 'label' })).toBe(
      '[EMAIL] wrote to [EMAIL], then [EMAIL] called [PHONE].',
    )
    expect(redactText('a@b.io', { style: 'blocks' })).toBe(BLOCKS)
    expect(BLOCKS).toHaveLength(8)
    expect(redactText('pin 10.0.0.1 and jane.doe@example.com', { style: 'blocks' })).toBe(
      `pin ${BLOCKS} and ${BLOCKS}`,
    )
  })

  it('leaves a text without anything to hide as it is', () => {
    expect(redactText('Nothing to see here: 42.')).toBe('Nothing to see here: 42.')
    expect(redactText('')).toBe('')
    expect(redactText(text, { groups: ['numbers'] })).toBe(text)
  })

  it('stays quick on long texts that are almost a match', () => {
    const started = Date.now()
    for (const piece of ['a', '1 ', 'ab:', 'password', 'x@', 'AB12 ', '4-', 'eyJ.']) {
      redactText(piece.repeat(200_000 / piece.length))
    }
    expect(Date.now() - started).toBeLessThan(3000)
  })
})
