import { decodeEntities } from '../../lib/html-entities.js'

export const run = (input) => decodeEntities(input)

export const examples = [
  { input: '&lt;p&gt;Fish &amp; chips&lt;/p&gt;', output: '<p>Fish & chips</p>' },
  { input: 'Caf&eacute; &#9749; &#x1F44D; &copy; 2026', output: 'Café ☕ 👍 © 2026' },
  { input: 'Unknown &stays; as is', output: 'Unknown &stays; as is' },
]
