export const outputLabel = 'PIN'

export const options = [
  { id: 'length', type: 'number', label: 'Digits', default: 4, min: 3, max: 12, integer: true },
  { id: 'count', type: 'number', label: 'How many', default: 1, min: 1, max: 100, integer: true },
  { id: 'avoidEasy', type: 'switch', label: 'Skip easy PINs (1111, 1234)', default: true },
]

/** One digit repeated, or digits counting up or down by one (1234, 9876, 8901). */
export function isEasy(pin) {
  const digits = Array.from(pin, Number)
  const steps = digits.slice(1).map((digit, i) => (digit - digits[i] + 10) % 10)
  return steps.every((step) => step === steps[0]) && [0, 1, 9].includes(steps[0])
}

export function generate({ length, count, avoidEasy }, random) {
  const make = () => {
    for (;;) {
      const pin = Array.from({ length }, () => random.int(10)).join('')
      if (!avoidEasy || !isEasy(pin)) return pin
    }
  }
  return Array.from({ length: count }, make).join('\n')
}

export const examples = [
  { options: { length: 4 }, seed: 1, output: '9392', pattern: /^\d{4}$/ },
  {
    options: { length: 6, count: 3 },
    seed: 1,
    output: '939263\n610202\n188166',
    pattern: /^(\d{6}(\n|$)){3}/,
  },
  { options: { length: 3, avoidEasy: false }, seed: 5, output: '291', pattern: /^\d{3}$/ },
]
