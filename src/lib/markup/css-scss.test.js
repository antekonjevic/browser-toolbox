import { describe, expect, it } from 'vitest'
import { cssToScss, selectorSteps } from './css-scss.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('selectorSteps', () => {
  it.each([
    ['.a', ['.a']],
    ['.a .b', ['.a', '.b']],
    ['.a > .b ~ c + d', ['.a', '> .b', '~ c', '+ d']],
    ['.a>.b', ['.a', '> .b']],
    ['a.b#c[d="e f"]:hover::before', ['a', '&.b', '&#c', '&[d="e f"]', '&:hover', '&::before']],
    ['a:not(.b, [c]) d', ['a', '&:not(.b, [c])', 'd']],
    [':root', [':root']],
    ['::selection', ['::selection']],
    ['*', ['*']],
    ['.a\\:b\\.c .d', ['.a\\:b\\.c', '.d']],
    ['[a="]\\""] b', ['[a="]\\""]', 'b']],
    ["[a='x.y']", ["[a='x.y']"]],
    ['a:nth-child(2n + 1)', ['a', '&:nth-child(2n + 1)']],
    ['a:is(b:not(c))', ['a', '&:is(b:not(c))']],
    ['50%', ['50%']],
  ])('%s', (selector, steps) => {
    expect(selectorSteps(selector)).toEqual(steps)
  })

  it.each(['& .a', '.a &', '.a)', '.a]', '.a:not(.b', '[a="b', '[a="b\\', ''])(
    'leaves %j alone',
    (selector) => {
      expect(selectorSteps(selector)).toBeNull()
    },
  )

  it('keeps a trailing backslash', () => {
    expect(selectorSteps('.a\\')).toEqual(['.a\\'])
  })
})

describe('cssToScss', () => {
  it('nests rules under the block before them', () => {
    expect(
      cssToScss(`/* Card */
.card { padding: 16px; border: 1px solid #ddd }
.card .title { font-weight: 600 }
.card .title:hover { color: red }
.card > a { color: blue }
.card:hover, .card:focus { border-color: #999 }`),
    ).toBe(`/* Card */

.card {
  padding: 16px;
  border: 1px solid #ddd;

  .title {
    font-weight: 600;

    &:hover {
      color: red;
    }
  }

  > a {
    color: blue;
  }
}

.card:hover,
.card:focus {
  border-color: #999;
}`)
  })

  it('never moves a rule past another one', () => {
    expect(
      cssToScss(
        '.x { top: 0 } .x .y { top: 1px } .x { left: 0 } .nav { a: b } .x .y { c: d } /* c */ .x .z { e: f }',
      ),
    ).toBe(`.x {
  top: 0;

  .y {
    top: 1px;
  }
}

.x {
  left: 0;
}

.nav {
  a: b;
}

.x .y {
  c: d;
}

/* c */

.x .z {
  e: f;
}`)
  })

  it('adds to a block that has no nested rules yet', () => {
    expect(cssToScss('.a { top: 0 } .a { left: 0 } .a .b .c { x: y } .a .b .c { z: w }')).toBe(
      `.a {
  top: 0;
  left: 0;

  .b .c {
    x: y;
    z: w;
  }
}`,
    )
  })

  it('joins a block with its only child', () => {
    expect(cssToScss('ul li a { x: y } ul li span { x: z } a.b:hover { c: d }', '\t')).toBe(
      `ul li {
\ta {
\t\tx: y;
\t}

\tspan {
\t\tx: z;
\t}
}

a.b:hover {
\tc: d;
}`,
    )
  })

  it('nests inside at-rules and keeps the rest as written', () => {
    expect(
      cssToScss(
        '@import "a.css"; @media (min-width: 600px) { .a .b { top: 0 } .a .c { top: 1px } } @font-face { font-family: A } .d { &:hover { e: f } .g { h: i } } .d .j { k: l } .m {}',
      ),
    ).toBe(`@import "a.css";

@media (min-width: 600px) {
  .a {
    .b {
      top: 0;
    }

    .c {
      top: 1px;
    }
  }
}

@font-face {
  font-family: A;
}

.d {
  &:hover {
    e: f;
  }

  .g {
    h: i;
  }

  .j {
    k: l;
  }
}

.m {}`)
  })

  it('reports CSS errors', () => {
    expect(() => cssToScss('a { b: c')).toThrow(ToolError)
  })
})
