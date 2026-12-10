import { describe, expect, it } from 'vitest'
import { run } from './tool.js'

const convert = (input, options) =>
  run(input, { component: true, name: 'Icon', props: true, comments: false, ...options })
const inside = (jsx) => jsx.split('\n').slice(2, -2).join('\n')

describe('SVG to JSX', () => {
  it('leaves out what an SVG file starts with', () => {
    const file =
      '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n' +
      '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n' +
      '<svg viewBox="0 0 1 1"/>'
    expect(convert(file, { component: false })).toBe('<svg viewBox="0 0 1 1" />')
    expect(convert('<!DOCTYPE svg [<!ENTITY a "b">]><svg/>', { component: false })).toBe('<svg />')
  })

  it('puts the props at the end of the opening tag, whatever stands in it', () => {
    const jsx = convert(
      `<svg viewBox="0 0 10 10" style="fill: url('a>b')" onclick="go(1 > 0)"><text>a > b</text></svg>`,
    )
    expect(inside(jsx)).toBe(
      `    <svg viewBox="0 0 10 10" style={{ fill: 'url(\\'a>b\\')' }} onClick={(event) => { go(1 > 0) }} {...props}>\n` +
        '      <text>a &gt; b</text>\n' +
        '    </svg>',
    )
    expect(inside(convert('<svg/>'))).toBe('    <svg {...props} />')
    expect(inside(convert('<svg>hi</svg>'))).toBe('    <svg {...props}>hi</svg>')
  })

  it('names the component', () => {
    expect(convert('<svg/>', { name: ' ArrowRight2 ' })).toContain('function ArrowRight2(props) {')
    expect(convert('<svg/>', { name: 'Dot', props: false })).toContain('function Dot() {')
    for (const name of ['icon', 'My Icon', '', '2Fast', 'Icon-A']) {
      expect(() => convert('<svg/>', { name })).toThrow(/must start with a capital letter/)
    }
    // Without a component the name is not used, so it is not checked.
    expect(convert('<svg/>', { name: '', component: false })).toBe('<svg />')
  })

  it('keeps comments only when asked to', () => {
    const svg = '<!-- a -->\n<svg><!-- b --><path d="M0 0"/></svg>'
    expect(convert(svg)).not.toContain('{/*')
    expect(convert(svg, { comments: true })).toContain('{/* a */}')
    expect(convert(svg, { comments: true })).toContain('{/* b */}')
  })

  it('takes only an SVG image', () => {
    for (const text of ['<div/>', '<svgx/>', 'svg', '<!-- <svg/> -->', '<p><svg/></p>']) {
      expect(() => convert(text)).toThrow(/must start with an <svg> tag/)
      expect(() => convert(text, { comments: true })).toThrow(/must start with an <svg> tag/)
    }
    expect(convert('  <SVG></SVG>', { component: false })).toBe('<svg />')
  })
})
