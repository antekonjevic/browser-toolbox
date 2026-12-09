import { describe, expect, it } from 'vitest'
import { tailwindV3ToV4, tailwindV4ToV3 } from './tailwind-theme.js'
import { ToolError } from '#toolkit/tool-error.js'

const CONFIG = `/** @type {import('tailwindcss').Config} */
const colors = require('tailwindcss/colors')

module.exports = {
  content: ['./src/**/*.{html,js}'],
  darkMode: 'class',
  prefix: 'tw-',
  important: true,
  theme: {
    screens: { sm: '640px', lg: '1024px', tall: { raw: '(min-height: 800px)' } },
    fontFamily: {
      sans: ['Inter', '"Open Sans"', 'sans-serif'],
      display: [['Oswald', 'sans-serif'], { fontFeatureSettings: '"cv11"' }],
      mono: 'ui-monospace, monospace',
    },
    extend: {
      colors: {
        brand: { DEFAULT: '#1e40af', light: '#3b82f6', 500: '#2563eb' },
        accent: 'rgb(var(--accent) / <alpha-value>)',
        gray: colors.slate,
        ...colors,
      },
      spacing: { 18: '4.5rem', '0.5': '0.125rem', '1/2': '50%' },
      fontSize: {
        huge: ['4rem', { lineHeight: '1', letterSpacing: '-0.02em', fontWeight: '700' }],
        tiny: ['0.625rem', '0.75rem'],
        big: '3rem',
      },
      fontWeight: { black: 950 },
      letterSpacing: { tightest: '-0.1em' },
      lineHeight: { relaxed: '1.75' },
      borderRadius: { DEFAULT: '6px', xl2: '1.25rem' },
      boxShadow: { glow: ['0 0 8px #3b82f6', '0 0 2px #1e40af'], DEFAULT: '0 1px 2px #0003' },
      dropShadow: { soft: '0 2px 4px rgb(0 0 0 / 0.2)' },
      blur: { xs: '2px' },
      maxWidth: { prose2: '72ch' },
      transitionTimingFunction: { bounce: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)' },
      aspectRatio: { photo: '4 / 3' },
      zIndex: { 60: '60' },
      animation: { wiggle: 'wiggle 1s ease-in-out infinite' },
      keyframes: {
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)', backgroundColor: 'red' },
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography'), require('@tailwindcss/forms')({ strategy: 'class' }), myPlugin],
  safelist: ['bg-red-500'],
}`

const THEME = `@import "tailwindcss" prefix(tw) important;

@plugin "@tailwindcss/typography";
@plugin "@tailwindcss/forms";

@custom-variant dark (&:is(.dark *));

@theme {
  --breakpoint-*: initial;
  --breakpoint-sm: 640px;
  --breakpoint-lg: 1024px;

  --font-*: initial;
  --font-sans: Inter, "Open Sans", sans-serif;
  --font-display: Oswald, sans-serif;
  --font-display--font-feature-settings: "cv11";
  --font-mono: ui-monospace, monospace;

  --color-brand: #1e40af;
  --color-brand-light: #3b82f6;
  --color-brand-500: #2563eb;
  --color-accent: rgb(var(--accent) / 1);

  --spacing-18: 4.5rem;
  --spacing-0_5: 0.125rem;

  --text-huge: 4rem;
  --text-huge--line-height: 1;
  --text-huge--letter-spacing: -0.02em;
  --text-huge--font-weight: 700;
  --text-tiny: 0.625rem;
  --text-tiny--line-height: 0.75rem;
  --text-big: 3rem;

  --font-weight-black: 950;

  --tracking-tightest: -0.1em;

  --leading-relaxed: 1.75;

  --radius: 6px;
  --radius-xl2: 1.25rem;

  --shadow-glow: 0 0 8px #3b82f6, 0 0 2px #1e40af;
  --shadow: 0 1px 2px #0003;

  --drop-shadow-soft: 0 2px 4px rgb(0 0 0 / 0.2);

  --blur-xs: 2px;

  --container-prose2: 72ch;

  --ease-bounce: cubic-bezier(0.68, -0.55, 0.27, 1.55);

  --aspect-photo: 4 / 3;

  --animate-wiggle: wiggle 1s ease-in-out infinite;

  @keyframes wiggle {
    0%, 100% {
      transform: rotate(-3deg);
    }
    50% {
      transform: rotate(3deg);
      background-color: red;
    }
  }
}

/*
  Not converted:
  - content: Tailwind 4 finds your files itself. Add @source for any it misses.
  - theme.screens.tall: only a color can hold more values inside it.
  - theme.extend.colors: “...colors” is left out.
  - theme.extend.colors.gray: not a plain value (colors.slate).
  - theme.extend.spacing.1/2: this key cannot be part of a variable name.
  - theme.extend.zIndex: Tailwind 4 has no theme variable for this key.
  - plugins[1]: the options given to @tailwindcss/forms are left out.
  - plugins[2]: only a plugin loaded with require() is converted (myPlugin).
  - safelist: use @source inline("…") for classes that must always be there.
*/`

describe('tailwindV3ToV4', () => {
  // Tailwind 4 builds the same CSS from this output as from the config itself,
  // but for the defaults a config replaces, which only the output takes away.
  it('converts a whole config', () => {
    expect(tailwindV3ToV4(CONFIG)).toBe(THEME)
  })

  it('reads a theme pasted without the config around it', () => {
    expect(
      tailwindV3ToV4(`{ colors: { brandBlue: '#00f' }, extend: { spacing: { gutter: '2rem' } } }`),
    ).toBe(`@import "tailwindcss";

@theme {
  --color-*: initial;
  --color-brand-blue: #00f;

  --spacing-gutter: 2rem;
}`)
  })

  it('reads a TypeScript config', () => {
    expect(
      tailwindV3ToV4(`import type { Config } from 'tailwindcss'

export default {
  content: ['./src/**/*.tsx'],
  theme: { extend: { colors: { ink: '#111' } } },
} satisfies Config`),
    ).toBe(`@import "tailwindcss";

@theme {
  --color-ink: #111;
}

/*
  Not converted:
  - content: Tailwind 4 finds your files itself. Add @source for any it misses.
*/`)
  })

  it('writes only the import for a config with nothing to convert', () => {
    expect(
      tailwindV3ToV4(
        `module.exports = { theme: {}, plugins: [], important: false, darkMode: 'media' }`,
      ),
    ).toBe(`@import "tailwindcss";`)
  })

  it('keeps a DEFAULT that is not the last part of a name', () => {
    expect(tailwindV3ToV4(`{ colors: { DEFAULT: { soft: '#eee' }, a: { DEFAULT: '#111' } } }`))
      .toBe(`@import "tailwindcss";

@theme {
  --color-*: initial;
  --color-DEFAULT-soft: #eee;
  --color-a: #111;
}`)
  })

  it('reports settings it cannot convert', () => {
    expect(
      tailwindV3ToV4(`module.exports = {
  prefix: 'My_',
  important: '#app',
  darkMode: ['variant', '&:not(.light *)'],
  plugins: plugins,
  corePlugins: { float: false },
  separator: '_',
  presets: [base],
  future: {},
  ...shared,
  theme: require('./theme'),
}`),
    ).toBe(`@import "tailwindcss";

/*
  Not converted:
  - config: “...shared” is left out.
  - prefix: a prefix in Tailwind 4 is lower-case letters only.
  - important: not converted.
  - darkMode: only the class and selector modes are converted.
  - plugins: not converted.
  - corePlugins: Tailwind 4 cannot turn off its own utilities.
  - separator: Tailwind 4 always uses a colon.
  - presets: convert each preset on its own, then @import its CSS.
  - future: not converted.
  - theme: not a plain value (require('./theme')).
*/`)
  })

  it('converts the selector mode of dark mode', () => {
    expect(tailwindV3ToV4(`module.exports = { darkMode: 'selector' }`)).toBe(`@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));`)
  })

  it('converts a dark mode selector of its own', () => {
    expect(
      tailwindV3ToV4(
        `module.exports = { darkMode: ['selector', '[data-theme="dark"]'], plugins: ['typography', require("daisyui")] }`,
      ),
    ).toBe(`@import "tailwindcss";

@plugin "daisyui";

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/*
  Not converted:
  - plugins[0]: only a plugin loaded with require() is converted.
*/`)
  })

  it('reports dark mode set to false', () => {
    expect(tailwindV3ToV4(`module.exports = { darkMode: false, prefix: 'x:' }`))
      .toBe(`@import "tailwindcss" prefix(x);

/*
  Not converted:
  - darkMode: only the class and selector modes are converted.
*/`)
  })

  it('reports theme values that are not plain', () => {
    expect(
      tailwindV3ToV4(`module.exports = {
  theme: {
    colors: colors,
    spacing: '1rem',
    [dynamic]: {},
    extend: {
      colors: ({ colors }) => ({ primary: colors.blue, secondary: colors.slate, third: colors.red }),
      fontFamily: { sans: ['Inter', fallback], body: [['Inter', 'serif'], { fontFeatureSettings: features, fontStretch: '50%', ...more }] },
      fontSize: { one: ['1rem'], three: ['1rem', '2', '3'], flag: true, none: null, odd: ['1rem', { lineHeight: 1.5 }] },
      screens: { wide: { min: '1200px' } },
      extend: fn,
    },
  },
}`),
    ).toBe(`@import "tailwindcss";

@theme {
  --font-body: Inter, serif;

  --text-one: 1rem;
  --text-three: 1rem, 2, 3;
  --text-odd: 1rem;
  --text-odd--line-height: 1.5;
}

/*
  Not converted:
  - theme: “[dynamic]: {}” is left out.
  - theme.colors: not a plain value (colors).
  - theme.spacing: the values of a theme key need names.
  - theme.extend.colors: not a plain value (({ colors }) => ({ primary: colors.blue,…).
  - theme.extend.fontFamily.sans: not a plain value.
  - theme.extend.fontFamily.body: “...more” is left out.
  - theme.extend.fontFamily.body.fontFeatureSettings: not a plain value (features).
  - theme.extend.fontFamily.body.fontStretch: not a setting Tailwind 4 reads here.
  - theme.extend.fontSize.flag: not a plain value.
  - theme.extend.fontSize.none: not a plain value.
  - theme.extend.screens.wide: only a color can hold more values inside it.
  - theme.extend.extend: not a plain value (fn).
*/`)
  })

  it('reports keyframes it cannot read', () => {
    expect(
      tailwindV3ToV4(`{
  keyframes: frames,
  extend: {
    keyframes: {
      spin: 'spin',
      ...more,
      fade: { from: { opacity: 0 }, to: 'visible', ...steps },
      slide: { '100%': { transform: 'none', ...rest, marginLeft: offset } },
    },
  },
}`),
    ).toBe(`@import "tailwindcss";

@theme {
  @keyframes fade {
    from {
      opacity: 0;
    }
  }

  @keyframes slide {
    100% {
      transform: none;
    }
  }
}

/*
  Not converted:
  - theme.keyframes: not a plain value (frames).
  - theme.extend.keyframes: “...more” is left out.
  - theme.extend.keyframes.spin: not a plain value.
  - theme.extend.keyframes.fade: “...steps” is left out.
  - theme.extend.keyframes.fade.to: not a plain value.
  - theme.extend.keyframes.slide.100%: “...rest” is left out.
  - theme.extend.keyframes.slide.100%.marginLeft: not a plain value (offset).
*/`)
  })

  it.each([
    ['', 'There is no config to read.'],
    [
      '@theme { --color-a: red; }',
      'No config object was found. Paste the config file, or the object it exports.',
    ],
    ['module.exports = { theme: {', 'Line 1, column 27: this { is never closed with }.'],
  ])('rejects %j', (input, message) => {
    expect(() => tailwindV3ToV4(input)).toThrow(new ToolError(message))
  })
})

describe('tailwindV4ToV3', () => {
  // Tailwind 3 loads this config and builds a class for every value in it.
  it('converts a whole theme', () => {
    expect(tailwindV4ToV3(THEME)).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  prefix: 'tw-',
  important: true,
  darkMode: 'class',
  theme: {
    screens: {
      sm: '640px',
      lg: '1024px',
    },
    fontFamily: {
      sans: ['Inter', 'Open Sans', 'sans-serif'],
      display: [['Oswald', 'sans-serif'], { fontFeatureSettings: '"cv11"' }],
      mono: ['ui-monospace', 'monospace'],
    },
    extend: {
      colors: {
        brand: '#1e40af',
        'brand-light': '#3b82f6',
        'brand-500': '#2563eb',
        accent: 'rgb(var(--accent) / 1)',
      },
      spacing: {
        18: '4.5rem',
        '0.5': '0.125rem',
      },
      fontSize: {
        huge: [
          '4rem',
          { lineHeight: '1', letterSpacing: '-0.02em', fontWeight: '700' },
        ],
        tiny: ['0.625rem', { lineHeight: '0.75rem' }],
        big: '3rem',
      },
      fontWeight: {
        black: '950',
      },
      letterSpacing: {
        tightest: '-0.1em',
      },
      lineHeight: {
        relaxed: '1.75',
      },
      borderRadius: {
        DEFAULT: '6px',
        xl2: '1.25rem',
      },
      boxShadow: {
        glow: '0 0 8px #3b82f6, 0 0 2px #1e40af',
        DEFAULT: '0 1px 2px #0003',
      },
      dropShadow: {
        soft: '0 2px 4px rgb(0 0 0 / 0.2)',
      },
      blur: {
        xs: '2px',
      },
      maxWidth: {
        prose2: '72ch',
      },
      transitionTimingFunction: {
        bounce: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)',
      },
      aspectRatio: {
        photo: '4 / 3',
      },
      animation: {
        wiggle: 'wiggle 1s ease-in-out infinite',
      },
      keyframes: {
        wiggle: {
          '0%, 100%': {
            transform: 'rotate(-3deg)',
          },
          '50%': {
            transform: 'rotate(3deg)',
            backgroundColor: 'red',
          },
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography'), require('@tailwindcss/forms')],
}`)
  })

  it('puts every key at the top when all defaults are reset', () => {
    expect(
      tailwindV4ToV3(`@import "tailwindcss";
@theme {
  --color-brand: #00f;
  --*: initial;
  --spacing-4: 1rem;
}`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  theme: {
    colors: {
      brand: '#00f',
    },
    spacing: {
      4: '1rem',
    },
  },
}`)
  })

  it('finds a reset written after the values', () => {
    expect(
      tailwindV4ToV3(`@theme {
  --color-brand: #00f;
  --color-*: initial;
  --inset-shadow-*: initial;
}`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  theme: {
    colors: {
      brand: '#00f',
    },
  },
}`)
  })

  it('reads the settings of the import', () => {
    expect(
      tailwindV4ToV3(`@import 'tailwindcss' prefix(tw) important;
@source "../src/**/*.html";
@source '../node_modules/ui';`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['../src/**/*.html', '../node_modules/ui'],
  prefix: 'tw-',
  important: true,
}`)
  })

  it('reads the parts of the import one at a time', () => {
    expect(
      tailwindV4ToV3(`@import "tailwindcss/theme.css" layer(theme);
@import url("tailwindcss/utilities.css");
@import "./other.css";
@import url(print.css);`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
}

/*
  Not converted:
  - @import "./other.css": not part of a Tailwind 3 config.
  - @import url(print.css): not part of a Tailwind 3 config.
*/`)
  })

  it('reads plugins', () => {
    expect(
      tailwindV4ToV3(`@plugin "@tailwindcss/typography";
@plugin '@tailwindcss/forms' {
  strategy: class;
}
@plugin typography;`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  plugins: [require('@tailwindcss/typography'), require('@tailwindcss/forms')],
}

/*
  Not converted:
  - @plugin "@tailwindcss/forms": its options are left out.
  - @plugin typography: not part of a Tailwind 3 config.
*/`)
  })

  it('reads the dark mode variants', () => {
    expect(tailwindV4ToV3(`@custom-variant dark (&:is(.dark *));`))
      .toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  darkMode: 'class',
}`)
  })

  it('reads a dark mode selector of its own', () => {
    expect(
      tailwindV4ToV3(`@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  darkMode: ['selector', '[data-theme="dark"]'],
}`)
  })

  it('reads a dark mode class of its own', () => {
    expect(tailwindV4ToV3(`@custom-variant dark (&:is(.night *));`))
      .toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  darkMode: ['class', '.night'],
}`)
  })

  it('reports a dark mode it cannot express', () => {
    expect(
      tailwindV4ToV3(`@custom-variant dark (@media (prefers-color-scheme: dark));
@custom-variant pointer-coarse (@media (pointer: coarse));`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
}

/*
  Not converted:
  - @custom-variant dark (@media (prefers-color-scheme: dark)): not a class Tailwind 3 can use for dark mode.
  - @custom-variant pointer-coarse (@media (pointer: coarse)): not part of a Tailwind 3 config.
*/`)
  })

  it('reports variables with no place in a config', () => {
    expect(
      tailwindV4ToV3(`@theme {
  --my-var: 1;
  --color-red-500: initial;
  --spacing: 0.25rem;
  --font-weight: 400;
  --radius: 4px;
  --shadow: none;
  --blur: 8px;
  --drop-shadow: 0 1px 1px #000;
  --text-lead--line-height: 2;
  --font-body--font-feature-settings: "ss01";
  --spacing-1_5: 6px;
  --spacing-a_b: 1px;
}`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  theme: {
    extend: {
      borderRadius: {
        DEFAULT: '4px',
      },
      boxShadow: {
        DEFAULT: 'none',
      },
      blur: {
        DEFAULT: '8px',
      },
      dropShadow: {
        DEFAULT: '0 1px 1px #000',
      },
      spacing: {
        '1.5': '6px',
        a_b: '1px',
      },
    },
  },
}

/*
  Not converted:
  - --my-var: Tailwind 3 has no theme key for this variable.
  - --color-red-500: a config cannot take away a single default.
  - --spacing: Tailwind 3 has no single value for spacing.
  - --font-weight: Tailwind 3 has no single value for fontWeight.
  - --text-lead--line-height: left out, as the value it belongs to is not set.
  - --font-body--font-feature-settings: left out, as the value it belongs to is not set.
*/`)
  })

  it('keeps the quotes a font name needs', () => {
    expect(
      tailwindV4ToV3(`@theme {
  --font-body: "Font 3", 'Open Sans', "A, B", system-ui, sans-serif;
  --font-stack: "Helvetica Neue", Helvetica, Arial, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif;
  --font-stack--font-variation-settings: "opsz" 32;
}`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  theme: {
    extend: {
      fontFamily: {
        body: ['"Font 3"', 'Open Sans', '"A, B"', 'system-ui', 'sans-serif'],
        stack: [
          [
            'Helvetica Neue',
            'Helvetica',
            'Arial',
            'Segoe UI',
            'Roboto',
            'Ubuntu',
            'Cantarell',
            'Noto Sans',
            'sans-serif',
          ],
          { fontVariationSettings: '"opsz" 32' },
        ],
      },
    },
  },
}`)
  })

  it('reads keyframes inside and outside the theme', () => {
    expect(
      tailwindV4ToV3(`/* animations */
@theme inline {
  /* one */
  --animate-in: in 1s;
  @keyframes in { from { opacity: 0; -webkit-transform: none } to { opacity: 1 } }
  .odd { color: red }
}
@keyframes out { to { opacity: 0 } }
@keyframes none { from { } }`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  theme: {
    extend: {
      animation: {
        in: 'in 1s',
      },
      keyframes: {
        in: {
          from: {
            opacity: '0',
            WebkitTransform: 'none',
          },
          to: {
            opacity: '1',
          },
        },
        out: {
          to: {
            opacity: '0',
          },
        },
        none: {
          from: {},
        },
      },
    },
  },
}`)
  })

  it('reports CSS that is not part of a config', () => {
    expect(
      tailwindV4ToV3(`@theme { --color-a: #000; }
@utility tab-4 { tab-size: 4; }
.card { color: red; }
@layer base { h1 { font-size: 2rem; } }
@source not "../legacy";
@source inline("underline");
color: red;`),
    ).toBe(`/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [], // add the paths of your templates
  theme: {
    extend: {
      colors: {
        a: '#000',
      },
    },
  },
}

/*
  Not converted:
  - @utility tab-4: not part of a Tailwind 3 config.
  - .card: not part of a Tailwind 3 config.
  - @layer base: not part of a Tailwind 3 config.
  - @source not "../legacy": not part of a Tailwind 3 config.
  - @source inline("underline"): not part of a Tailwind 3 config.
  - color: red: not part of a Tailwind 3 config.
*/`)
  })

  it.each([
    ['', 'There is no CSS to read.'],
    ['.card { color: red; }', 'No @theme block or other Tailwind 4 rule was found in this CSS.'],
    ['module.exports = {}', 'No @theme block or other Tailwind 4 rule was found in this CSS.'],
    ['@theme { --color-a: red;', 'Line 1, column 8: this { is never closed with }.'],
  ])('rejects %j', (input, message) => {
    expect(() => tailwindV4ToV3(input)).toThrow(new ToolError(message))
  })
})
