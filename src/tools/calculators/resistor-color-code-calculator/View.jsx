import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

// Where the bands sit on the body: the digits and the multiplier from the
// left, the tolerance (and the temperature coefficient) apart on the right.
const LEFT = 74
const STEP = 26
const RIGHT = { 4: [232], 5: [236], 6: [214, 240] }

/** The resistor as a picture, with its bands in their colors. */
function Resistor({ stripes }) {
  if (!stripes) return null
  const apart = RIGHT[stripes.length]
  const together = stripes.length - apart.length
  const names = stripes.map((stripe) => stripe.label.toLowerCase()).join(', ')
  return (
    <svg
      viewBox="0 0 320 80"
      role="img"
      aria-label={`A resistor with ${stripes.length} bands: ${names}`}
      data-output="resistor"
      style={{ width: '100%', maxWidth: 420, display: 'block' }}
    >
      <line x1="0" y1="40" x2="320" y2="40" stroke="#868e96" strokeWidth="4" />
      <rect x="50" y="12" width="220" height="56" rx="10" fill="#e6cfa7" stroke="#a58a5f" />
      {stripes.map((stripe, index) => (
        <rect
          key={index}
          data-band={stripe.label}
          x={index < together ? LEFT + index * STEP : apart[index - together]}
          y="12"
          width="14"
          height="56"
          fill={stripe.paint}
          stroke="#5c5346"
          strokeWidth="0.5"
        />
      ))}
    </svg>
  )
}

export default function ResistorColorCode() {
  return <StatsTool tool={tool}>{(result) => <Resistor stripes={result?.stripes} />}</StatsTool>
}
