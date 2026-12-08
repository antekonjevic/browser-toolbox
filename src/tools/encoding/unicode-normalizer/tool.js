export const options = [
  {
    id: 'form',
    type: 'segmented',
    label: 'Form',
    data: [
      { value: 'NFC', label: 'NFC' },
      { value: 'NFD', label: 'NFD' },
      { value: 'NFKC', label: 'NFKC' },
      { value: 'NFKD', label: 'NFKD' },
    ],
    default: 'NFC',
  },
]

export const run = (input, { form }) => input.normalize(form)

export const examples = [
  { input: 'e\u0301', output: 'é' },
  { input: 'é', options: { form: 'NFD' }, output: 'e\u0301' },
  { input: 'ﬁ ① ²', options: { form: 'NFKC' }, output: 'fi 1 2' },
]
