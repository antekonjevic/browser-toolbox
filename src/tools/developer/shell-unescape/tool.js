import { shellWords } from '#lib/text/escapes.js'

export const inputLabel = 'Shell text'
export const outputLabel = 'Words, one per line'

export const options = [
  {
    id: 'style',
    type: 'segmented',
    label: 'Read as',
    data: [
      { value: 'posix', label: 'sh, Bash, Zsh' },
      { value: 'powershell', label: 'PowerShell' },
    ],
    default: 'posix',
  },
]

export const run = (input, { style }) => shellWords(input, style).join('\n')

export const examples = [
  { input: "'it'\\''s a file name.txt'", output: "it's a file name.txt" },
  {
    input:
      'grep -r "two words" file\\ name.txt \'$HOME\' "$HOME \\"x\\" \\n" $\'tab\\there\\x21\\u00e9\\101\\q\\U1F600\'',
    output: 'grep\n-r\ntwo words\nfile name.txt\n$HOME\n$HOME "x" \\n\ntab\there!éAq😀',
  },
  { input: 'echo one \\\ntwo "three \\\nfour" ""', output: 'echo\none\ntwo\nthree four\n' },
  {
    input: "Write-Output 'it''s' \"say \"\"hi\"\" `\"there`\" `n`$x\" a`b 'two''quotes''here'",
    options: { style: 'powershell' },
    output: 'Write-Output\nit\'s\nsay "hi" "there" \n$x\nab\ntwo\'quotes\'here',
  },
  { input: "$'\\xZZ \\U110000'", output: 'xZZ U110000' },
]

export const invalid = [
  "echo $'ends with \\",
  "echo 'never closed",
  'echo "never closed',
  "echo $'never closed",
  { input: "'it''s", options: { style: 'powershell' } },
  'trailing "quote\\',
]
