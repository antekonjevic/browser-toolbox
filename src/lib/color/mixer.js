// What the shade and the tint generator share: a color mixed step by step
// with black or with white.
import { FORMAT_FIELD, readColor, writeColor, writeHex } from './color.js'
import { valuesText } from './css.js'
import { shades, tints } from './palette.js'

const KINDS = {
  shade: { mixed: shades, end: 'black' },
  tint: { mixed: tints, end: 'white' },
}

/** The exports of the form that makes the shades ("shade") or tints ("tint") of a color. */
export function mixer(kind) {
  const { mixed, end } = KINDS[kind]
  return {
    outputLabel: `${kind === 'shade' ? 'Shades' : 'Tints'}`,
    fields: [
      { id: 'color', type: 'color', label: 'Color', default: '#1c7ed6' },
      {
        id: 'steps',
        type: 'number',
        label: 'Number of colors',
        description: `From the color itself toward ${end}, in even steps.`,
        default: 10,
        min: 2,
        max: 20,
        integer: true,
      },
      FORMAT_FIELD,
      { id: 'variables', type: 'switch', label: 'As CSS variables', default: false },
    ],
    build({ color, steps, format, variables }) {
      const colors = mixed(readColor(color), steps).map((item) => ({
        color: writeHex(item),
        label: `${Math.round(item.share * 100)}%`,
        written: writeColor(item, format),
      }))
      return {
        colors: colors.map(({ color: hex, label }) => ({ color: hex, label })),
        text: valuesText(
          colors.map(({ label, written }) => [`${kind}-${label.slice(0, -1)}`, written]),
          variables,
        ),
      }
    },
  }
}
