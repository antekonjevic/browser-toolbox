export const options = [
  {
    id: 'mode',
    type: 'segmented',
    label: 'Encode',
    data: [
      { value: 'component', label: 'Everything (query values, path parts)' },
      { value: 'uri', label: 'Keep URL structure (: / ? & =)' },
    ],
    default: 'component',
  },
  {
    id: 'spaces',
    type: 'segmented',
    label: 'Spaces as',
    data: [
      { value: 'percent', label: '%20' },
      { value: 'plus', label: '+ (form encoding)' },
    ],
    default: 'percent',
  },
]

export function run(input, { mode, spaces }) {
  const encoded = mode === 'uri' ? encodeURI(input) : encodeURIComponent(input)
  return spaces === 'plus' ? encoded.replaceAll('%20', '+') : encoded
}

export const examples = [
  { input: 'a b&c=d/é', output: 'a%20b%26c%3Dd%2F%C3%A9' },
  { input: 'name=Zoë Smith', options: { spaces: 'plus' }, output: 'name%3DZo%C3%AB+Smith' },
  {
    input: 'https://example.com/a b?q=é&x=1',
    options: { mode: 'uri' },
    output: 'https://example.com/a%20b?q=%C3%A9&x=1',
  },
]
