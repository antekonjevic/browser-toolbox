// VAT identification numbers of the European Union and the United Kingdom:
// the way each country writes them and the check digits each one carries.
// Whether a number is registered is not something a page can know; that is
// what VIES, the lookup of the European Commission, is for.
import { luhnCheckDigit, luhnValid, mod97 } from './account-numbers.js'

const digit = (text, at) => text.charCodeAt(at) - 48
/** The digits of a number, each multiplied by its weight, added up. */
const weighted = (number, weights) =>
  weights.reduce((total, weight, i) => total + weight * digit(number, i), 0)
const descending = (from, count) => Array.from({ length: count }, (_, i) => from - i)

/** ISO 7064 mod 11,10: the check that German and Croatian numbers carry. */
function mod1110(number) {
  let check = 5
  for (let i = 0; i < number.length; i++)
    check = ((((check || 10) * 2) % 11) + digit(number, i)) % 10
  return check === 1
}

/** Whether a day exists in the calendar. */
function realDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

// Personal numbers that some countries also use as VAT numbers.

/** Bulgaria: the personal number (EGN), with a date of birth in it. */
function bulgarianPerson(number) {
  let [year, month] = [1900 + Number(number.slice(0, 2)), Number(number.slice(2, 4))]
  if (month > 40) [year, month] = [year + 100, month - 40]
  else if (month > 20) [year, month] = [year - 100, month - 20]
  return (
    realDate(year, month, Number(number.slice(4, 6))) &&
    (weighted(number, [2, 4, 8, 5, 10, 9, 7, 3, 6]) % 11) % 10 === digit(number, 9)
  )
}

/** Czechia and Slovakia: the birth number, of 9 digits until 1953 and 10 since. */
function birthNumber(number) {
  let year = 1900 + Number(number.slice(0, 2))
  const month = (Number(number.slice(2, 4)) % 50) % 20
  if (number.length === 9) {
    if (year >= 1980) year -= 100
    if (year > 1953) return false
  } else if (year < 1954) {
    year += 100
  }
  if (!realDate(year, month, Number(number.slice(4, 6)))) return false
  return number.length === 9 || (Number(number.slice(0, 9)) % 11) % 10 === digit(number, 9)
}

/** Romania: the personal number (CNP), with a date of birth and a county in it. */
function romanianPerson(number) {
  const century = { 1: 1900, 2: 1900, 3: 1800, 4: 1800, 5: 2000, 6: 2000 }[number[0]] ?? 1900
  const county = Number(number.slice(7, 9))
  const known = (county >= 1 && county <= 48) || [51, 52, 70, 80, 81, 82, 83].includes(county)
  const check = weighted(number, [2, 7, 9, 1, 4, 6, 3, 5, 8, 2, 7, 9]) % 11
  return (
    realDate(
      century + Number(number.slice(1, 3)),
      Number(number.slice(3, 5)),
      Number(number.slice(5, 7)),
    ) &&
    known &&
    (check === 10 ? 1 : check) === digit(number, 12)
  )
}

const SPANISH_LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE'
const IRISH_LETTERS = 'WABCDEFGHIJKLMNOPQRSTUV'
const FRENCH_KEYS = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'

function spanish(number) {
  const [first, middle, last] = [number[0], number.slice(1, 8), number[8]]
  const letter = (digits) => SPANISH_LETTERS[Number(digits) % 23]
  // A person: eight digits, or X, Y or Z for 0, 1 or 2 in front of seven.
  if (/\d/.test(first)) return letter(first + middle) === last
  if ('XYZ'.includes(first)) return letter('XYZ'.indexOf(first) + middle) === last
  if ('KLM'.includes(first)) return letter(middle) === last
  // A company: the check is a digit or the letter that stands for it.
  const check = luhnCheckDigit(middle)
  return last === check || last === 'JABCDEFGHI'[check]
}

function french(number) {
  const [key, siren] = [number.slice(0, 2), number.slice(2)]
  if (!siren.startsWith('000') && !luhnValid(siren)) return false
  if (/^\d\d$/.test(key)) return Number(key) === Number(`${siren}12`) % 97
  const [first, second] = [FRENCH_KEYS.indexOf(key[0]), FRENCH_KEYS.indexOf(key[1])]
  const check = /\d/.test(key[0]) ? first * 24 + second - 10 : first * 34 + second - 100
  return (Number(siren) + 1 + Math.floor(check / 11)) % 11 === check % 11
}

function irish(number) {
  const check = (digits, second) =>
    IRISH_LETTERS[(weighted(digits, descending(8, 7)) + 9 * IRISH_LETTERS.indexOf(second)) % 23]
  // Since 2013 a second letter may follow; W, the first of the alphabet, counts as none.
  if (/^\d{7}/.test(number)) return number[7] === check(number.slice(0, 7), number[8] ?? 'W')
  // The older form: a digit, a letter or sign, five digits.
  return number[7] === check(`0${number.slice(2, 7)}${number[0]}`, 'W')
}

function british(number) {
  // Government departments and health authorities have short numbers of their own.
  const body = /^(GD|HA)(8888)?(\d{3})(\d\d)?$/.exec(number)
  if (body) {
    const [, kind, long, three, two] = body
    if ((kind === 'GD') !== Number(three) < 500) return false
    return long ? two !== undefined && Number(three) % 97 === Number(two) : two === undefined
  }
  const rest = weighted(number, [8, 7, 6, 5, 4, 3, 2, 10, 1]) % 97
  return rest === 0 || (Number(number.slice(0, 3)) >= 100 && (rest === 42 || rest === 55))
}

const UK = {
  shape: '9 or 12 digits, or GD or HA and 3 digits',
  pattern: /^(\d{9}|\d{12}|(GD|HA)\d{3}|(GD|HA)8888\d{5})$/,
  valid: british,
}

/**
 * Every country with the way its numbers are written after the two letters
 * (`shape` in words, `pattern` to test it) and the check they carry (`valid`).
 */
export const VAT_COUNTRIES = {
  AT: {
    name: 'Austria',
    shape: 'U and 8 digits',
    pattern: /^U\d{8}$/,
    valid: (n) => (16 - luhnSum(n.slice(1, 8))) % 10 === digit(n, 8),
  },
  BE: {
    name: 'Belgium',
    shape: '10 digits, the first 0 or 1',
    pattern: /^[01]\d{9}$/,
    valid: (n) => Number(n) > 0 && (Number(n.slice(0, 8)) + Number(n.slice(8))) % 97 === 0,
  },
  BG: {
    name: 'Bulgaria',
    shape: '9 or 10 digits',
    pattern: /^\d{9,10}$/,
    valid(n) {
      if (n.length === 9) {
        let check = weighted(n, [1, 2, 3, 4, 5, 6, 7, 8]) % 11
        if (check === 10) check = weighted(n, [3, 4, 5, 6, 7, 8, 9, 10]) % 11
        return check % 10 === digit(n, 8)
      }
      // A person, a foreigner, or another body: each has a check of its own.
      const foreigner = weighted(n, [21, 19, 17, 13, 11, 9, 7, 3, 1]) % 10
      const other = (11 - (weighted(n, [4, 3, 2, 7, 6, 5, 4, 3, 2]) % 11)) % 11
      return bulgarianPerson(n) || foreigner === digit(n, 9) || other === digit(n, 9)
    },
  },
  CY: {
    name: 'Cyprus',
    shape: '8 digits and a letter',
    pattern: /^(?!12)\d{8}[A-Z]$/,
    valid(n) {
      const odd = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21]
      let sum = 0
      for (let i = 0; i < 8; i++) sum += i % 2 === 0 ? odd[digit(n, i)] : digit(n, i)
      return String.fromCharCode(65 + (sum % 26)) === n[8]
    },
  },
  CZ: {
    name: 'Czechia',
    shape: '8, 9 or 10 digits',
    pattern: /^\d{8,10}$/,
    valid(n) {
      if (n.length === 8) {
        const check = (11 - (weighted(n, descending(8, 7)) % 11)) % 11
        return n[0] !== '9' && (check || 1) % 10 === digit(n, 7)
      }
      if (n.length === 9 && n[0] === '6') {
        const check = weighted(n.slice(1), descending(8, 7)) % 11
        return (8 - ((10 - check) % 11) + 10) % 10 === digit(n, 8)
      }
      return birthNumber(n)
    },
  },
  DE: {
    name: 'Germany',
    shape: '9 digits, the first not 0',
    pattern: /^[1-9]\d{8}$/,
    valid: mod1110,
  },
  DK: {
    name: 'Denmark',
    shape: '8 digits, the first not 0',
    pattern: /^[1-9]\d{7}$/,
    valid: (n) => weighted(n, [2, 7, 6, 5, 4, 3, 2, 1]) % 11 === 0,
  },
  EE: {
    name: 'Estonia',
    shape: '9 digits',
    pattern: /^\d{9}$/,
    valid: (n) => weighted(n, [3, 7, 1, 3, 7, 1, 3, 7, 1]) % 10 === 0,
  },
  EL: {
    name: 'Greece',
    shape: '9 digits',
    pattern: /^\d{9}$/,
    valid(n) {
      let sum = 0
      for (let i = 0; i < 8; i++) sum = sum * 2 + digit(n, i)
      return ((sum * 2) % 11) % 10 === digit(n, 8)
    },
  },
  ES: {
    name: 'Spain',
    shape: 'a letter or digit, 7 digits, and a letter or digit',
    pattern: /^[0-9A-HJ-NP-SU-Z]\d{7}[0-9A-Z]$/,
    valid: spanish,
  },
  FI: {
    name: 'Finland',
    shape: '8 digits',
    pattern: /^\d{8}$/,
    valid: (n) => weighted(n, [7, 9, 10, 5, 8, 4, 2, 1]) % 11 === 0,
  },
  FR: {
    name: 'France',
    shape: '2 letters or digits (never I or O) and 9 digits',
    pattern: /^[0-9A-HJ-NP-Z]{2}\d{9}$/,
    valid: french,
  },
  HR: { name: 'Croatia', shape: '11 digits', pattern: /^\d{11}$/, valid: mod1110 },
  HU: {
    name: 'Hungary',
    shape: '8 digits',
    pattern: /^\d{8}$/,
    valid: (n) => weighted(n, [9, 7, 3, 1, 9, 7, 3, 1]) % 10 === 0,
  },
  IE: {
    name: 'Ireland',
    shape: '7 digits and 1 or 2 letters, or a digit, a letter, 5 digits and a letter',
    pattern: /^(\d{7}[A-W]{1,2}|\d[A-Z+*]\d{5}[A-W])$/,
    valid: irish,
  },
  IT: {
    name: 'Italy',
    shape: '11 digits',
    // The eighth to tenth digits are the tax office: 001 to 100, or one of four others.
    pattern: /^(?!0{7})\d{7}(0(?!00)\d\d|100|120|121|888|999)\d$/,
    valid: luhnValid,
  },
  LT: {
    name: 'Lithuania',
    shape: '9 or 12 digits',
    pattern: /^(\d{7}1\d|\d{10}1\d)$/,
    valid(n) {
      const body = n.slice(0, -1)
      const sum = (shift) =>
        [...body].reduce((t, d, i) => t + (1 + ((i + shift) % 9)) * Number(d), 0)
      let check = sum(0) % 11
      if (check === 10) check = sum(2) % 11
      return check % 10 === digit(n, n.length - 1)
    },
  },
  LU: {
    name: 'Luxembourg',
    shape: '8 digits',
    pattern: /^\d{8}$/,
    valid: (n) => Number(n.slice(0, 6)) % 89 === Number(n.slice(6)),
  },
  LV: {
    name: 'Latvia',
    shape: '11 digits',
    pattern: /^\d{11}$/,
    valid(n) {
      if (n[0] > '3') return weighted(n, [9, 1, 4, 8, 3, 10, 2, 5, 7, 6, 1]) % 11 === 3
      // A person: the day, month and year of birth come first, unless the number starts with 32.
      const born =
        n.startsWith('32') ||
        realDate(
          1800 + digit(n, 6) * 100 + Number(n.slice(4, 6)),
          Number(n.slice(2, 4)),
          Number(n.slice(0, 2)),
        )
      const check = (1 + weighted(n, [10, 5, 8, 4, 2, 1, 6, 3, 7, 9])) % 11
      return born && check % 10 === digit(n, 10)
    },
  },
  MT: {
    name: 'Malta',
    shape: '8 digits, the first not 0',
    pattern: /^[1-9]\d{7}$/,
    valid: (n) => weighted(n, [3, 4, 6, 7, 8, 9, 10, 1]) % 37 === 0,
  },
  NL: {
    name: 'Netherlands',
    shape: '9 digits, B and 2 digits',
    pattern: /^(?!0{9})\d{9}B(?!00)\d\d$/,
    // The older numbers hold a citizen service number; the newer ones are checked as an IBAN is.
    valid: (n) => (weighted(n, descending(9, 8)) - digit(n, 8)) % 11 === 0 || mod97(`NL${n}`) === 1,
  },
  PL: {
    name: 'Poland',
    shape: '10 digits',
    pattern: /^\d{10}$/,
    valid: (n) => weighted(n, [6, 5, 7, 2, 3, 4, 5, 6, 7, -1]) % 11 === 0,
  },
  PT: {
    name: 'Portugal',
    shape: '9 digits, the first not 0',
    pattern: /^[1-9]\d{8}$/,
    valid: (n) => ((1100 - weighted(n, descending(9, 8))) % 11) % 10 === digit(n, 8),
  },
  RO: {
    name: 'Romania',
    shape: '2 to 10 digits, the first not 0, or the 13 digits of a person',
    pattern: /^([1-9]\d{1,9}|[1-9]\d{12})$/,
    valid(n) {
      if (n.length === 13) return romanianPerson(n)
      const body = n.slice(0, -1).padStart(9, '0')
      return (
        ((10 * weighted(body, [7, 5, 3, 2, 1, 7, 5, 3, 2])) % 11) % 10 === digit(n, n.length - 1)
      )
    },
  },
  SE: {
    name: 'Sweden',
    shape: '12 digits, the last two 01',
    pattern: /^\d{10}01$/,
    valid: (n) => luhnValid(n.slice(0, 10)),
  },
  SI: {
    name: 'Slovenia',
    shape: '8 digits, the first not 0',
    pattern: /^[1-9]\d{7}$/,
    valid(n) {
      const check = 11 - (weighted(n, descending(8, 7)) % 11)
      return check !== 11 && check % 10 === digit(n, 7)
    },
  },
  SK: {
    name: 'Slovakia',
    shape: '10 digits',
    pattern: /^\d{10}$/,
    valid: (n) =>
      birthNumber(n) || (n[0] !== '0' && '234789'.includes(n[2]) && Number(n) % 11 === 0),
  },
  GB: { name: 'United Kingdom', ...UK },
  XI: { name: 'Northern Ireland', ...UK },
}

/** The sum of the Luhn check of a run of digits, modulo 10. */
function luhnSum(digits) {
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    const value = digit(digits, digits.length - 1 - i)
    sum += i % 2 === 1 ? (value * 2 > 9 ? value * 2 - 9 : value * 2) : value
  }
  return sum % 10
}

/**
 * Checks one VAT number, written with or without spaces, dots and dashes.
 * `country` is a code of VAT_COUNTRIES for a number written without its two
 * letters, or 'auto' to take them from the number. Gives { valid, problem }
 * and, when the country is known, { code, country, number } with the number
 * written out in full. `problem` says what is wrong.
 */
export function checkVat(text, country = 'auto') {
  const written = text
    .trim()
    .toUpperCase()
    .replace(/[\s./,:-]/g, '')
  // Greece writes EL, though its country code is GR.
  const start = written.slice(0, 2) === 'GR' ? 'EL' : written.slice(0, 2)
  let code = country
  let rest = written
  if (country === 'auto' || start === country) {
    if (!VAT_COUNTRIES[start]) {
      return {
        valid: false,
        problem: /^[A-Z]{2}/.test(start)
          ? `${start} is not the code of a country of the European Union or of the United Kingdom`
          : 'a VAT number starts with the two letters of its country, such as DE; without them, choose the country above',
      }
    }
    code = start
    rest = written.slice(2)
  }
  const entry = VAT_COUNTRIES[code]
  // Belgium wrote a (0) in front for a time, and nine digits before that; Greece wrote eight.
  if (code === 'BE') rest = rest.replace(/^\(0\)/, '0').replace(/^(\d{9})$/, '0$1')
  if (code === 'EL') rest = rest.replace(/^(\d{8})$/, '0$1')
  const facts = { code, country: entry.name, number: `${code}${rest}` }
  if (!entry.pattern.test(rest)) {
    return {
      ...facts,
      valid: false,
      problem: `after ${code}, a VAT number of ${entry.name} has ${entry.shape}`,
    }
  }
  if (!entry.valid(rest)) {
    return {
      ...facts,
      valid: false,
      problem:
        'the number does not pass the check its digits carry, so a character is mistyped or two have changed places',
    }
  }
  return { ...facts, valid: true, problem: null }
}
