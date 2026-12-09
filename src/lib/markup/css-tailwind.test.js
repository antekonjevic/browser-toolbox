import { describe, expect, it } from 'vitest'
import {
  arbitrary,
  atRuleVariant,
  cssToTailwind,
  parts,
  selectorVariants,
  utilitiesFor,
} from './css-tailwind.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('utilitiesFor', () => {
  // Every class in this table was compiled with Tailwind CSS 4.3 and gave
  // the declaration on its left.
  it.each([
    ['display', 'none', 'hidden'],
    ['display', 'inline-flex', 'inline-flex'],
    ['position', 'sticky', 'sticky'],
    ['visibility', 'hidden', 'invisible'],
    ['box-sizing', 'border-box', 'box-border'],
    ['float', 'left', 'float-left'],
    ['clear', 'both', 'clear-both'],
    ['isolation', 'isolate', 'isolate'],
    ['object-fit', 'cover', 'object-cover'],
    ['object-position', 'top', 'object-top'],
    ['overflow', 'hidden', 'overflow-hidden'],
    ['overflow-x', 'auto', 'overflow-x-auto'],
    ['overscroll-behavior', 'contain', 'overscroll-contain'],
    ['inset', '0', 'inset-0'],
    ['inset', '0 auto', 'inset-y-0 inset-x-auto'],
    ['inset', '1px 2px 3px 4px', 'top-px right-0.5 bottom-0.75 left-1'],
    ['top', '50%', 'top-1/2'],
    ['left', '-4px', '-left-1'],
    ['right', 'auto', 'right-auto'],
    ['bottom', '1.5rem', 'bottom-6'],
    ['z-index', '10', 'z-10'],
    ['z-index', '-1', '-z-1'],
    ['z-index', 'auto', 'z-auto'],
    ['flex-direction', 'column', 'flex-col'],
    ['flex-wrap', 'wrap', 'flex-wrap'],
    ['flex', '1', 'flex-1'],
    ['flex', '1 1 0%', 'flex-1'],
    ['flex', 'none', 'flex-none'],
    ['flex', '0 1 auto', 'flex-initial'],
    ['flex', '2 2 10px', 'flex-[2_2_10px]'],
    ['flex-grow', '1', 'grow'],
    ['flex-grow', '0', 'grow-0'],
    ['flex-grow', '2', 'grow-2'],
    ['flex-shrink', '0', 'shrink-0'],
    ['flex-basis', '50%', 'basis-1/2'],
    ['flex-basis', 'auto', 'basis-auto'],
    ['order', '2', 'order-2'],
    ['order', '-1', '-order-1'],
    ['justify-content', 'space-between', 'justify-between'],
    ['justify-content', 'flex-end', 'justify-end'],
    ['align-items', 'center', 'items-center'],
    ['align-items', 'baseline', 'items-baseline'],
    ['align-self', 'flex-start', 'self-start'],
    ['align-content', 'space-around', 'content-around'],
    ['justify-items', 'center', 'justify-items-center'],
    ['justify-self', 'end', '[justify-self:end]'],
    ['place-content', 'center', 'place-content-center'],
    ['place-items', 'center', 'place-items-center'],
    ['place-self', 'stretch', 'place-self-stretch'],
    ['gap', '8px', 'gap-2'],
    ['gap', '8px 1rem', 'gap-y-2 gap-x-4'],
    ['row-gap', '2px', 'gap-y-0.5'],
    ['column-gap', '0.75rem', 'gap-x-3'],
    ['grid-template-columns', 'repeat(3, minmax(0, 1fr))', 'grid-cols-3'],
    ['grid-template-columns', '200px 1fr', 'grid-cols-[200px_1fr]'],
    ['grid-template-rows', 'none', 'grid-rows-none'],
    ['grid-column', 'span 2 / span 2', 'col-span-2'],
    ['grid-column', '1 / -1', 'col-span-full'],
    ['grid-row', 'auto', 'row-auto'],
    ['grid-column-start', '2', 'col-start-2'],
    ['grid-row-end', 'auto', 'row-end-auto'],
    ['grid-auto-flow', 'column dense', 'grid-flow-col-dense'],
    ['justify-self', 'start', '[justify-self:start]'],
    ['justify-self', 'center', 'justify-self-center'],
    ['justify-self', 'stretch', 'justify-self-stretch'],
    ['justify-items', 'start', 'justify-items-start'],
    ['justify-items', 'end', 'justify-items-end'],
    ['justify-items', 'normal', 'justify-items-normal'],
    ['place-items', 'start', 'place-items-start'],
    ['place-items', 'end', 'place-items-end'],
    ['place-items', 'baseline', 'place-items-baseline'],
    ['place-self', 'start', 'place-self-start'],
    ['place-self', 'end', 'place-self-end'],
    ['place-content', 'space-between', 'place-content-between'],
    ['place-content', 'start', 'place-content-start'],
    ['place-content', 'stretch', 'place-content-stretch'],
    ['place-content', 'baseline', 'place-content-baseline'],
    ['align-content', 'baseline', 'content-baseline'],
    ['align-content', 'normal', 'content-normal'],
    ['align-self', 'baseline', 'self-baseline'],
    ['justify-content', 'normal', 'justify-normal'],
    ['justify-content', 'stretch', 'justify-stretch'],
    ['padding', '16px', 'p-4'],
    ['padding', '8px 16px', 'py-2 px-4'],
    ['padding', '1px 2px 3px', 'pt-px px-0.5 pb-0.75'],
    ['padding', '1px 2px 1px 2px', 'py-px px-0.5'],
    ['padding', '4px 8px 12px 16px', 'pt-1 pr-2 pb-3 pl-4'],
    ['padding', '5px', 'p-1.25'],
    ['padding', '13px', 'p-3.25'],
    ['padding', '1em', 'p-[1em]'],
    ['padding-inline', '1rem', 'px-4'],
    ['padding-block', '2px', 'py-0.5'],
    ['margin', '0 auto', 'my-0 mx-auto'],
    ['margin', '-8px', '-m-2'],
    ['margin-top', '-0.5rem', '-mt-2'],
    ['margin-left', 'auto', 'ml-auto'],
    ['margin-inline', 'auto', 'mx-auto'],
    ['width', '100%', 'w-full'],
    ['width', '100vw', 'w-screen'],
    ['width', 'auto', 'w-auto'],
    ['width', '50%', 'w-1/2'],
    ['width', '33.333333%', 'w-1/3'],
    ['width', '320px', 'w-80'],
    ['width', 'min-content', 'w-min'],
    ['width', 'fit-content', 'w-fit'],
    ['width', 'calc(100% - 16px)', 'w-[calc(100%_-_16px)]'],
    ['height', '100vh', 'h-screen'],
    ['height', '100%', 'h-full'],
    ['height', '1px', 'h-px'],
    ['min-width', '0', 'min-w-0'],
    ['min-width', '100%', 'min-w-full'],
    ['max-width', 'none', 'max-w-none'],
    ['max-width', '28rem', 'max-w-112'],
    ['max-width', '1200px', 'max-w-300'],
    ['min-height', '100vh', 'min-h-screen'],
    ['max-height', '100vh', 'max-h-screen'],
    ['max-height', 'none', 'max-h-none'],
    ['font-size', '14px', 'text-sm'],
    ['font-size', '1.125rem', 'text-lg'],
    ['font-size', '15px', 'text-[15px]'],
    ['font-size', 'var(--size)', 'text-[length:var(--size)]'],
    ['font-size', '128px', 'text-9xl'],
    ['font-weight', '600', 'font-semibold'],
    ['font-weight', 'bold', 'font-bold'],
    ['font-weight', '550', 'font-[550]'],
    ['font-weight', 'var(--w)', 'font-[weight:var(--w)]'],
    ['font-style', 'italic', 'italic'],
    ['font-style', 'normal', 'not-italic'],
    ['font-family', '"Open Sans", sans-serif', 'font-[family-name:"Open_Sans",_sans-serif]'],
    ['font-family', 'var(--font)', 'font-[family-name:var(--font)]'],
    ['font-family', 'Inter', 'font-[family-name:Inter]'],
    ['line-height', '1.5', 'leading-normal'],
    ['line-height', '1', 'leading-none'],
    ['line-height', '1.2', 'leading-[1.2]'],
    ['line-height', '24px', 'leading-6'],
    ['line-height', '1.75rem', 'leading-7'],
    ['line-height', '150%', 'leading-[150%]'],
    ['letter-spacing', '0.05em', 'tracking-wider'],
    ['letter-spacing', '-.025em', 'tracking-tight'],
    ['letter-spacing', 'normal', 'tracking-normal'],
    ['letter-spacing', '1px', 'tracking-[1px]'],
    ['text-align', 'center', 'text-center'],
    ['color', '#fff', 'text-white'],
    ['color', 'white', 'text-white'],
    ['color', '#1d4ed8', 'text-[#1d4ed8]'],
    ['color', 'rgb(0 0 0 / 50%)', 'text-[rgb(0_0_0_/_50%)]'],
    ['color', 'rgba(0, 0, 0, 0.5)', 'text-[rgba(0,0,0,0.5)]'],
    ['color', 'currentColor', 'text-current'],
    ['color', 'var(--brand)', 'text-[color:var(--brand)]'],
    ['color', 'red', 'text-[red]'],
    ['text-transform', 'uppercase', 'uppercase'],
    ['text-transform', 'none', 'normal-case'],
    ['text-decoration-line', 'underline', 'underline'],
    ['text-decoration-line', 'none', 'no-underline'],
    ['text-overflow', 'ellipsis', 'text-ellipsis'],
    ['text-indent', '1rem', 'indent-4'],
    ['white-space', 'nowrap', 'whitespace-nowrap'],
    ['white-space', 'pre-wrap', 'whitespace-pre-wrap'],
    ['word-break', 'break-all', 'break-all'],
    ['word-break', 'keep-all', 'break-keep'],
    ['overflow-wrap', 'break-word', 'break-words'],
    ['vertical-align', 'middle', 'align-middle'],
    ['list-style-type', 'none', 'list-none'],
    ['list-style-position', 'inside', 'list-inside'],
    ['content', '""', 'content-[""]'],
    ['content', '"a b"', 'content-["a_b"]'],
    ['grid-column', 'Main-Start / Main-End', 'col-[Main-Start_/_Main-End]'],
    ['justify-self', 'flex-end', 'justify-self-end'],
    ['background-color', '#F8FAFC', 'bg-[#F8FAFC]'],
    ['background-color', 'transparent', 'bg-transparent'],
    ['background-color', 'var(--bg)', 'bg-[color:var(--bg)]'],
    ['background', '#fff', 'bg-white'],
    ['background', 'none', 'bg-none'],
    ['background', 'var(--surface)', 'bg-[color:var(--surface)]'],
    [
      'background',
      'linear-gradient(to right, #fff, #000)',
      '[background:linear-gradient(to_right,#fff,#000)]',
    ],
    ['background', 'url(a_b.png) no-repeat center', '[background:url(a_b.png)_no-repeat_center]'],
    ['background-image', 'url("img/a b.png")', 'bg-[url("img/a b.png")]'],
    [
      'background-image',
      'linear-gradient(to right, red, blue)',
      'bg-[linear-gradient(to_right,red,blue)]',
    ],
    ['background-image', 'var(--img)', 'bg-[image:var(--img)]'],
    ['background-image', 'none', 'bg-none'],
    ['background-size', 'cover', 'bg-cover'],
    ['background-repeat', 'no-repeat', 'bg-no-repeat'],
    ['background-repeat', 'repeat-x', 'bg-repeat-x'],
    ['background-repeat', 'round', 'bg-repeat-round'],
    ['background-position', 'center', 'bg-center'],
    ['background-attachment', 'fixed', 'bg-fixed'],
    ['background-clip', 'text', 'bg-clip-text'],
    ['background-clip', 'padding-box', 'bg-clip-padding'],
    ['border', '1px solid #e5e7eb', 'border border-[#e5e7eb]'],
    ['border', '2px dashed red', 'border-2 border-dashed border-[red]'],
    ['border', 'none', 'border-none'],
    ['border', '0', 'border-0'],
    ['border', '1px solid', 'border'],
    ['border', 'solid', '[border:solid]'],
    ['border', '1px solid var(--line)', 'border border-[color:var(--line)]'],
    ['border', 'thin solid red', '[border:thin_solid_red]'],
    ['border-bottom', '1px solid #eee', 'border-b border-b-[#eee]'],
    ['border-top', 'none', '[border-top:none]'],
    ['border-left', '4px solid currentColor', 'border-l-4 border-l-current'],
    ['border-width', '1px', 'border'],
    ['border-width', '2px', 'border-2'],
    ['border-width', '0', 'border-0'],
    ['border-width', '1.5px', 'border-[1.5px]'],
    ['border-width', 'var(--w)', 'border-[length:var(--w)]'],
    ['border-top-width', '1px', 'border-t'],
    ['border-bottom-width', '3px', 'border-b-3'],
    ['border-style', 'dashed', 'border-dashed'],
    ['border-style', 'none', 'border-none'],
    ['border-color', '#ccc', 'border-[#ccc]'],
    ['border-color', 'red blue', '[border-color:red_blue]'],
    ['border-top-color', 'transparent', 'border-t-transparent'],
    ['border-collapse', 'collapse', 'border-collapse'],
    ['border-radius', '8px', 'rounded-lg'],
    ['border-radius', '0.5rem', 'rounded-lg'],
    ['border-radius', '9999px', 'rounded-full'],
    ['border-radius', '50%', 'rounded-[50%]'],
    ['border-radius', '4px 8px', 'rounded-[4px_8px]'],
    ['border-radius', '0', 'rounded-none'],
    ['border-radius', '3px', 'rounded-[3px]'],
    ['border-top-left-radius', '12px', 'rounded-tl-xl'],
    ['border-bottom-right-radius', '2px', 'rounded-br-xs'],
    ['outline', 'none', 'outline-none'],
    ['outline', '2px solid blue', '[outline:2px_solid_blue]'],
    ['outline-style', 'dashed', 'outline-dashed'],
    ['outline-width', '2px', 'outline-2'],
    ['outline-offset', '2px', 'outline-offset-2'],
    ['outline-offset', '-1px', 'outline-offset-[-1px]'],
    ['outline-color', '#2563eb', 'outline-[#2563eb]'],
    ['box-shadow', 'none', 'shadow-none'],
    ['box-shadow', '0 1px 2px rgba(0, 0, 0, 0.05)', 'shadow-[0_1px_2px_rgba(0,0,0,0.05)]'],
    [
      'box-shadow',
      '0 0 0 1px #000, inset 0 1px 0 rgb(255 255 255 / 10%)',
      'shadow-[0_0_0_1px_#000,inset_0_1px_0_rgb(255_255_255_/_10%)]',
    ],
    ['opacity', '0.5', 'opacity-50'],
    ['opacity', '.35', 'opacity-35'],
    ['opacity', '50%', 'opacity-50'],
    ['opacity', '0', 'opacity-0'],
    ['opacity', '1', 'opacity-100'],
    ['opacity', '0.333', 'opacity-[0.333]'],
    ['cursor', 'pointer', 'cursor-pointer'],
    ['cursor', 'not-allowed', 'cursor-not-allowed'],
    ['cursor', 'url(c.png), auto', 'cursor-[url(c.png),auto]'],
    ['pointer-events', 'none', 'pointer-events-none'],
    ['user-select', 'none', 'select-none'],
    ['resize', 'vertical', 'resize-y'],
    ['resize', 'both', 'resize'],
    ['appearance', 'none', 'appearance-none'],
    ['table-layout', 'fixed', 'table-fixed'],
    ['scroll-behavior', 'smooth', 'scroll-smooth'],
    ['transition-property', 'none', 'transition-none'],
    ['transition-property', 'opacity', '[transition-property:opacity]'],
    ['transition-duration', '150ms', 'duration-150'],
    ['transition-duration', '0.2s', 'duration-200'],
    ['transition-duration', '0.3333s', 'duration-[0.3333s]'],
    ['transition-delay', '1s', 'delay-1000'],
    ['transition-timing-function', 'linear', 'ease-linear'],
    ['transition-timing-function', 'ease-in', '[transition-timing-function:ease-in]'],
    ['transition', 'all 0.2s ease', '[transition:all_0.2s_ease]'],
    ['transform', 'none', 'transform-none'],
    ['transform', 'rotate(45deg) translateX(10px)', '[transform:rotate(45deg)_translateX(10px)]'],
    ['aspect-ratio', '16 / 9', 'aspect-video'],
    ['aspect-ratio', '1 / 1', 'aspect-square'],
    ['aspect-ratio', '4 / 3', 'aspect-4/3'],
    ['aspect-ratio', 'auto', 'aspect-auto'],
    ['aspect-ratio', '1.5', 'aspect-[1.5]'],
    ['fill', 'currentColor', 'fill-current'],
    ['fill', 'none', 'fill-none'],
    ['stroke', '#000', 'stroke-black'],
    ['stroke-width', '2', 'stroke-2'],
    ['stroke-width', '1.5', 'stroke-[1.5]'],
    ['stroke-width', 'var(--sw)', 'stroke-[length:var(--sw)]'],
    ['accent-color', '#2563eb', 'accent-[#2563eb]'],
    ['caret-color', 'transparent', 'caret-transparent'],
    ['mask-type', 'alpha', '[mask-type:alpha]'],
    ['--my-var', '10px', '[--my-var:10px]'],
    ['-webkit-line-clamp', '2', '[-webkit-line-clamp:2]'],
    ['will-change', 'transform', '[will-change:transform]'],
    ['grid-area', '1 / 2 / 3 / 4', '[grid-area:1_/_2_/_3_/_4]'],
    ['border', '1px solid rgb(0 0 0 / 10%)', 'border border-[rgb(0_0_0_/_10%)]'],
    ['font-size', '0', 'text-[length:0]'],
    ['line-height', '0', 'leading-[0]'],
    ['line-height', 'normal', 'leading-[normal]'],
    ['color', 'RED !important', 'text-[RED]!'],
    ['border-width', '-1px', 'border-[-1px]'],
    [
      'grid-template-columns',
      '[Full-Start] 1fr [Full-End]',
      'grid-cols-[[Full-Start]_1fr_[Full-End]]',
    ],
    ['opacity', 'var(--o)', 'opacity-[var(--o)]'],
    ['transition-duration', 'fast', 'duration-[fast]'],
    ['background', 'color-mix(in srgb, red 50%, blue)', 'bg-[color-mix(in_srgb,red_50%,blue)]'],
    ['font-size', '2em', 'text-[2em]'],
    ['z-index', '1.5', 'z-[1.5]'],
    ['content', '"a_b"', 'content-["a\\_b"]'],
    ['background-image', 'url(a_b.png)', 'bg-[url(a_b.png)]'],
    ['fill', 'var(--f)', 'fill-[color:var(--f)]'],
    ['border-top', '2px dotted', '[border-top:2px_dotted]'],
    ['font-size', 'calc(1rem + 1vw)', 'text-[calc(1rem_+_1vw)]'],
    ['font-size', 'clamp(1rem, 2vw, 2rem)', 'text-[clamp(1rem,2vw,2rem)]'],
    ['color', 'color-mix(in srgb, red, blue)', 'text-[color-mix(in_srgb,red,blue)]'],
    ['width', 'var(--w)', 'w-[var(--w)]'],
    ['background-color', 'currentColor', 'bg-current'],
    ['width', '-50%', 'w-[-50%]'],
    ['padding', '-4px', 'p-[-4px]'],
    ['margin', '-4px -8px', '-my-1 -mx-2'],
    ['text-indent', '-1rem', '-indent-4'],
    ['inset', '-1px', '-inset-px'],
    ['top', '-50%', '-top-1/2'],
    ['border', '2px dotted', 'border-2 border-dotted'],
    ['gap', '-1px', 'gap-[-1px]'],
    ['font-size', 'var(--s)', 'text-[length:var(--s)]'],
    ['padding', '1px 2px 3px 4px 5px', '[padding:1px_2px_3px_4px_5px]'],
    ['gap', '1px 2px 3px', '[gap:1px_2px_3px]'],
    ['top', '1e3px', 'top-[1e3px]'],
    ['z-index', 'calc(1 + 1)', 'z-[calc(1_+_1)]'],
    ['flex', '1.5', 'flex-[1.5]'],
    ['opacity', '-1', 'opacity-[-1]'],
    ['transition-duration', '-1s', 'duration-[-1s]'],
    ['left', '-100%', '-left-full'],
    ['margin', '12.5%', 'm-[12.5%]'],
    ['padding', '0px', 'p-0'],
    ['padding', '0.1px', 'p-[0.1px]'],
    ['margin-left', '-1px', '-ml-px'],
    ['border-radius', '1em', 'rounded-[1em]'],
    ['border-radius', '10px / 20px', 'rounded-[10px_/_20px]'],
    ['color', '#FFF', 'text-white'],
    ['display', 'FLEX', 'flex'],
    ['display', '-webkit-box', '[display:-webkit-box]'],
    ['outline-offset', '1.5px', 'outline-offset-[1.5px]'],
    ['background', 'RED', '[background:RED]'],
    ['background', 'rgb(0 0 0)', 'bg-[rgb(0_0_0)]'],
    ['background', 'hsl(0 0% 0% / calc(1 - 0.5))', 'bg-[hsl(0_0%_0%_/_calc(1_-_0.5))]'],
    ['letter-spacing', '0', 'tracking-normal'],
    ['letter-spacing', '-0.05em', 'tracking-tighter'],
    ['aspect-ratio', '1', 'aspect-square'],
    ['grid-template-columns', 'subgrid', 'grid-cols-subgrid'],
    ['grid-template-columns', 'repeat(2, minmax(0px, 1fr))', 'grid-cols-2'],
    ['toString', '1', '[toString:1]'],
    ['constructor', 'x', '[constructor:x]'],
    ['cursor', 'zoom-in', 'cursor-zoom-in'],
    ['stroke', 'none', 'stroke-none'],
    ['border', '1px', 'border'],
    ['border', '1px solid thick', '[border:1px_solid_thick]'],
    ['margin', '1px 2px 3px', 'mt-px mx-0.5 mb-0.75'],
    ['inset', '1px 2px 3px', 'top-px inset-x-0.5 bottom-0.75'],
    ['max-width', '50%', 'max-w-1/2'],
    ['height', '12.5rem', 'h-50'],
    ['font-size', '1rem', 'text-base'],
    ['border-bottom-left-radius', '9999px', 'rounded-bl-full'],
    ['border-top-right-radius', '5px 6px', 'rounded-tr-[5px_6px]'],
    ['transition-delay', '150ms', 'delay-150'],
    [
      'transition-timing-function',
      'cubic-bezier(0.4, 0, 0.2, 1)',
      '[transition-timing-function:cubic-bezier(0.4,0,0.2,1)]',
    ],
    ['transform', 'translate(1px, 2px)', '[transform:translate(1px,2px)]'],
    ['box-shadow', '0 0 url_x', 'shadow-[0_0_url\\_x]'],
    ['flex', 'initial', 'flex-initial'],
    ['flex', 'auto', 'flex-auto'],
    ['flex-shrink', '1', 'shrink'],
    ['flex-shrink', '2', 'shrink-2'],
    ['order', '1.5', 'order-[1.5]'],
    ['text-decoration', 'underline', '[text-decoration:underline]'],
  ])('%s: %s', (property, value, classes) => {
    expect(utilitiesFor(property, value).join(' ')).toBe(classes)
  })
})

describe('arbitrary values', () => {
  it('writes spaces as underscores and keeps url() and quoted text', () => {
    expect(arbitrary('0 1px 2px rgba(0, 0, 0, 0.5)')).toBe('0_1px_2px_rgba(0,0,0,0.5)')
    expect(arbitrary('a_b  c')).toBe('a\\_b_c')
    expect(arbitrary('url(a_b c.png) no-repeat')).toBe('url(a_b c.png)_no-repeat')
    expect(arbitrary('"Open Sans", serif')).toBe('"Open_Sans",_serif')
  })

  it('splits a value at its top-level spaces', () => {
    expect(parts('1px  solid rgb(0 0 0 / 50%)')).toEqual(['1px', 'solid', 'rgb(0 0 0 / 50%)'])
    expect(parts('')).toEqual([])
  })
})

describe('selectorVariants', () => {
  it.each([
    ['.btn', '.btn', []],
    ['.btn:hover', '.btn', ['hover']],
    ['.btn:HOVER::before', '.btn', ['hover', 'before']],
    ['.card .title:first-child:after', '.card .title', ['first', 'after']],
    ['a:nth-child(3n + 1)', 'a', ['[&:nth-child(3n_+_1)]']],
    ['a:hover > b', 'a:hover > b', []],
    [':root', ':root', []],
    ['::selection', '::selection', []],
    ['& > a:hover', '& > a:hover', []],
    ['input[type="text"]::placeholder', 'input[type="text"]', ['placeholder']],
  ])('%s', (selector, base, variants) => {
    expect(selectorVariants(selector)).toEqual({ base, variants })
  })
})

describe('atRuleVariant', () => {
  it.each([
    ['@media (min-width: 640px)', 'sm'],
    ['@media (min-width: 48rem)', 'md'],
    ['@media screen and (min-width: 1024px)', 'lg'],
    ['@media (min-width: 1280px)', 'xl'],
    ['@media (min-width: 1536px)', '2xl'],
    ['@media (min-width: 700px)', 'min-[700px]'],
    ['@media (min-width: 40em)', 'min-[40em]'],
    ['@MEDIA (Prefers-Color-Scheme: dark)', 'dark'],
    ['@media print', 'print'],
    ['@media (prefers-reduced-motion: no-preference)', 'motion-safe'],
    [
      '@media (max-width: 600px) and (orientation: portrait)',
      '[@media(max-width:600px)_and_(orientation:portrait)]',
    ],
    ['@supports (display: grid)', 'supports-[display:grid]'],
    ['@supports not (display: grid)', '[@supports_not_(display:grid)]'],
    ['@container (min-width: 400px)', '[@container(min-width:400px)]'],
    ['@container sidebar (min-width: 400px)', '[@container_sidebar_(min-width:400px)]'],
    ['@keyframes spin', null],
    ['@font-face', null],
    ['@layer base', null],
  ])('%s', (head, variant) => {
    expect(atRuleVariant(head)).toBe(variant)
  })
})

describe('cssToTailwind', () => {
  it('gives one list of classes for each element, with variants for its states', () => {
    expect(
      cssToTailwind(`.button { display: inline-flex; padding: 8px 16px; color: #fff; background-color: #2563eb }
.button:hover { background-color: #1d4ed8 }
.button:focus-visible::after { margin: 0 auto !important }
@media (min-width: 768px) { .button { padding: 10px 20px } .card .title { font-weight: 600 } }
@media (prefers-color-scheme: dark) { @supports (display: grid) { .button { display: grid } } }`),
    ).toBe(`/* .button */
inline-flex py-2 px-4 text-white bg-[#2563eb] hover:bg-[#1d4ed8] focus-visible:after:my-0! focus-visible:after:mx-auto! md:py-2.5 md:px-5 dark:supports-[display:grid]:grid

/* .card .title */
md:font-semibold`)
  })

  it('reads bare declarations as one list', () => {
    expect(cssToTailwind('display: flex; gap: 8px; display: flex')).toBe('flex gap-2')
  })

  it('joins pairs that have one class', () => {
    expect(
      cssToTailwind(
        '.a { width: 40px; height: 40px; overflow: hidden; color: red; text-overflow: ellipsis; white-space: nowrap } .b { width: 100vw; height: 100vh } .c { width: 1px; height: 2px } .d { overflow: hidden; white-space: nowrap }',
      ),
    ).toBe(`/* .a */
size-10 text-[red] truncate

/* .b */
w-screen h-screen

/* .c */
w-px h-0.5

/* .d */
overflow-hidden whitespace-nowrap`)
  })

  it('keeps selector lists and nested rules by their full selector', () => {
    expect(
      cssToTailwind(
        '.a, .b:hover { top: 0 } .c { color: red; &:hover { color: blue } .d { left: 0 } & + & { right: 0 } @media print { display: none } } .e:hover { .f { bottom: 0 } }',
      ),
    ).toBe(`/* .a, .b:hover */
top-0

/* .c */
text-[red] hover:text-[blue] print:hidden

/* .c .d */
left-0

/* .c + .c */
right-0

/* .e:hover .f */
bottom-0`)
  })

  it('lists what has no classes', () => {
    expect(
      cssToTailwind(
        '@import "a.css"; @import "b.css"; /* c */ @keyframes spin { to { top: 0 } } @font-face { font-family: A } .a { animation: spin 1s linear infinite }',
      ),
    ).toBe(`/* .a */
[animation:spin_1s_linear_infinite]

/* Not converted, keep these in your CSS: @import, @keyframes spin, @font-face */`)
  })

  it('reports CSS errors', () => {
    expect(() => cssToTailwind('a { b: c')).toThrow(ToolError)
  })
})
