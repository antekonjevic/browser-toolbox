// Angles.
import { unitConverter } from '#lib/units/convert.js'
import { ANGLE } from '#lib/units/tables.js'

export const { inputs, outputs, calculate } = unitConverter(ANGLE, { value: 180, unit: 'deg' })

export const examples = [
  {
    values: { value: 180, unit: 'deg' },
    results: {
      deg: 180,
      rad: 3.14159265358979,
      mrad: 3141.59265358979,
      grad: 200,
      turn: 0.5,
      arcmin: 10800,
      arcsec: 648000,
    },
  },
  {
    values: { value: 1, unit: 'rad' },
    results: {
      deg: 57.2957795130823,
      rad: 1,
      mrad: 1000,
      grad: 63.6619772367581,
      turn: 0.159154943091895,
      arcmin: 3437.74677078494,
      arcsec: 206264.806247096,
    },
  },
  {
    values: { value: 0.25, unit: 'turn' },
    results: {
      deg: 90,
      rad: 1.5707963267949,
      mrad: 1570.7963267949,
      grad: 100,
      turn: 0.25,
      arcmin: 5400,
      arcsec: 324000,
    },
  },
  {
    values: { value: 100, unit: 'grad' },
    results: {
      deg: 90,
      rad: 1.5707963267949,
      mrad: 1570.7963267949,
      grad: 100,
      turn: 0.25,
      arcmin: 5400,
      arcsec: 324000,
    },
  },
]
