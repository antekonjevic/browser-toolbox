// How colors look with a color vision deficiency.
import { rgbToOklch, toLinear, toStored } from './color.js'

// What light of each primary looks like without one kind of cone, at full
// strength (Machado, Oliveira and Fernandes, 2009). The rows work on linear light.
const MATRICES = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  // No color at all: only how light it is.
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
}

export const DEFICIENCIES = [
  { value: 'protanopia', label: 'Protanopia', about: 'no red cones' },
  { value: 'deuteranopia', label: 'Deuteranopia', about: 'no green cones' },
  { value: 'tritanopia', label: 'Tritanopia', about: 'no blue cones' },
  { value: 'achromatopsia', label: 'Achromatopsia', about: 'no color' },
]

const clamp = (value) => Math.min(1, Math.max(0, value))

/** The color as someone with the deficiency sees it. */
export function simulate({ r, g, b, alpha = 1 }, deficiency) {
  const light = [r, g, b].map(toLinear)
  const [red, green, blue] = MATRICES[deficiency].map((row) =>
    toStored(clamp(row[0] * light[0] + row[1] * light[1] + row[2] * light[2])),
  )
  return { r: red, g: green, b: blue, alpha }
}

/**
 * The same for the pixels of an image: `data` is RGBA bytes, changed in place.
 * Works through a table, so that a large image takes no longer than it must.
 */
export function simulatePixels(data, deficiency) {
  const [first, second, third] = MATRICES[deficiency]
  const light = Float64Array.from({ length: 256 }, (_, value) => toLinear(value / 255))
  const stored = (value) => Math.round(toStored(clamp(value)) * 255)
  for (let at = 0; at < data.length; at += 4) {
    const [r, g, b] = [light[data[at]], light[data[at + 1]], light[data[at + 2]]]
    data[at] = stored(first[0] * r + first[1] * g + first[2] * b)
    data[at + 1] = stored(second[0] * r + second[1] * g + second[2] * b)
    data[at + 2] = stored(third[0] * r + third[1] * g + third[2] * b)
  }
  return data
}

/**
 * How far apart two colors look, as their distance in Oklab: 0 for the same
 * color, 1 from black to white. About 0.02 is the least difference one can see.
 */
export function difference(one, other) {
  const [a, b] = [one, other].map((color) => {
    const { l, c, h } = rgbToOklch(color)
    return [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]
  })
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}
