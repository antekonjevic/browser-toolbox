// The check digits that card numbers and IBANs carry.

/** Whether a run of digits passes the Luhn check, as every payment card number does. */
export function luhnValid(digits) {
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let digit = digits.charCodeAt(digits.length - 1 - i) - 48
    // Every second digit from the right counts double, with the digits of the double added up.
    if (i % 2 === 1) digit = digit * 2 > 9 ? digit * 2 - 9 : digit * 2
    sum += digit
  }
  return digits.length > 0 && sum % 10 === 0
}

/** The rest after dividing by 97 of a number written in digits and capital letters, where A is 10 and Z is 35. */
export function mod97(text) {
  let rest = 0
  for (const char of text) {
    const value = char <= '9' ? char : String(char.charCodeAt(0) - 55)
    for (const digit of value) rest = (rest * 10 + Number(digit)) % 97
  }
  return rest
}

/**
 * Whether an IBAN written without spaces and in capitals has the right check
 * digits (ISO 7064, mod 97-10). The length each country uses is not checked.
 */
export function ibanChecks(iban) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false
  // The country and check digits go to the end.
  return mod97(iban.slice(4) + iban.slice(0, 4)) === 1
}

/** The two check digits that make a country code and an account part (BBAN) an IBAN. */
export const ibanCheckDigits = (country, bban) =>
  String(98 - mod97(`${bban}${country}00`)).padStart(2, '0')

/** The last digit that makes a run of digits pass the Luhn check. */
export function luhnCheckDigit(digits) {
  for (let digit = 0; ; digit++) if (luhnValid(`${digits}${digit}`)) return String(digit)
}
