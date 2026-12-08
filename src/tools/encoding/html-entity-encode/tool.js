import { encodeEntities } from '#lib/text/html-entities.js'

export const options = [
  { id: 'nonAscii', type: 'switch', label: 'Also encode characters beyond ASCII', default: false },
]

export const run = (input, { nonAscii }) => encodeEntities(input, { nonAscii })

export const examples = [
  {
    input: '<p class="note">Fish & chips</p>',
    output: '&lt;p class=&quot;note&quot;&gt;Fish &amp; chips&lt;/p&gt;',
  },
  { input: "It's 5 > 3", output: 'It&#39;s 5 &gt; 3' },
  { input: 'Café ☕', options: { nonAscii: true }, output: 'Caf&#xe9; &#x2615;' },
]
