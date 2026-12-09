import { htmlToJsx } from '#lib/markup/html-jsx.js'

export const inputLabel = 'HTML'
export const outputLabel = 'JSX'

export const options = [
  { id: 'component', type: 'switch', label: 'Wrap in a component', default: false },
]

export const run = (input, { component }) => htmlToJsx(input, { component })

export const examples = [
  {
    input:
      '<div class="card" style="max-width: 320px; background-color: #fff">\n  <label for="email">Email</label>\n  <input type="email" id="email" maxlength="80" required>\n  <button onclick="send()" disabled>Send</button>\n  <!-- shown after sending -->\n  <p>Thanks &amp; bye {soon}</p>\n</div>',
    output:
      '<div className="card" style={{ maxWidth: \'320px\', backgroundColor: \'#fff\' }}>\n  <label htmlFor="email">Email</label>{\' \'}\n  <input type="email" id="email" maxLength={80} required />{\' \'}\n  <button onClick={(event) => { send() }} disabled>Send</button>\n  {/* shown after sending */}\n  <p>Thanks &amp; bye &#123;soon&#125;</p>\n</div>',
  },
  {
    input:
      '<svg viewBox="0 0 24 24" stroke-width="2" fill="none"><path stroke-linecap="round" d="M5 12h14"/></svg>\n<span>Add</span>',
    options: {
      component: true,
    },
    output:
      'export default function Component() {\n  return (\n    <>\n      <svg viewBox="0 0 24 24" strokeWidth="2" fill="none">\n        <path strokeLinecap="round" d="M5 12h14" />\n      </svg>{\' \'}\n      <span>Add</span>\n    </>\n  )\n}',
  },
]

export const invalid = ['<p style="color red">a</p>', '<!DOCTYPE html>']
