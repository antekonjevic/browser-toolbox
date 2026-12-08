import { validateEnv } from '../../lib/env.js'

export const inputLabel = '.env file'
export const outputLabel = 'Report'

export const run = (input) => validateEnv(input)

export const examples = [
  {
    input:
      '# Database\nDATABASE_URL="postgres://localhost:5432/app"\nexport DEBUG=false\nAPI_KEY=\nGREETING="Hello,\nworld"',
    output: 'Valid .env file.\n\nVariables: 4\nEmpty values: API_KEY',
  },
  {
    input: 'PORT = 3000\nNAME=My App\nPORT=8080',
    output:
      'Valid .env file.\n\nVariables: 2\nEmpty values: none\n\nWarning, line 1: there are spaces around =, which shells do not allow.\nWarning, line 2: the value contains spaces. Quote it so shells read it as one value.\nWarning, line 3: PORT is already set on line 1.',
  },
]

export const invalid = ['PORT\nHOST=localhost', 'KEY="never closed']
