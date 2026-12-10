// One quantity in several units: a value in any of them, shown in all of them.
import { finite } from '#toolkit/format.js'

/**
 * Without the noise in the last digits of binary arithmetic: 63360.00000000001
 * inches in a mile are 63360. A whole number is left as it is.
 */
export const tidy = (value) => (Number.isInteger(value) ? value : Number(value.toPrecision(15)))

/**
 * The inputs, outputs and function of a unit converter. `units` is a list of
 * `{ id, label, symbol }` with either `size` (how many base units one of it
 * is) or, for a unit that is not a plain multiple, `toBase(value)` and
 * `fromBase(base)`. `value` and `unit` are what the page starts with, and
 * `check(base)` may refuse a value by throwing.
 */
export function unitConverter(
  units,
  { value = 1, unit = units[0].id, check, significant = 10 } = {},
) {
  const byId = new Map(units.map((one) => [one.id, one]))
  return {
    inputs: [
      { id: 'value', type: 'number', label: 'Value', default: value },
      {
        id: 'unit',
        type: 'select',
        label: 'Unit',
        data: units.map((one) => ({ value: one.id, label: `${one.label} (${one.symbol})` })),
        default: unit,
      },
    ],
    // Ten digits are more than most of the definitions carry.
    outputs: units.map((one) => ({
      id: one.id,
      label: one.label,
      significant,
      suffix: ` ${one.symbol}`,
    })),
    calculate({ value, unit }) {
      const from = byId.get(unit)
      const base = from.toBase ? from.toBase(value) : value * from.size
      check?.(base)
      return Object.fromEntries(
        units.map((one) => [
          one.id,
          tidy(finite(one.fromBase ? one.fromBase(base) : base / one.size)),
        ]),
      )
    },
  }
}
