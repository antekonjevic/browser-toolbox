import { Text } from '@mantine/core'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

const WIDTH = 600
const BAR = 30
const GAP = 14
const LABEL = 44
// Only so many ways of cutting are drawn; the plan in words has them all.
const MOST_ROWS = 40

const trim = (value) => String(Math.round(value * 1000) / 1000)

/** The plan as a drawing: a bar for each way a stock piece is cut, to scale. */
function Diagram({ result }) {
  if (!result) return null
  const { stock, groups } = result
  const rows = groups.slice(0, MOST_ROWS)
  const scale = (WIDTH - LABEL) / stock
  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${rows.length * (BAR + GAP) - GAP}`}
        role="img"
        aria-label={`The cutting plan as a drawing: ${result.count} stock pieces, cut in ${groups.length} different ways`}
        data-output="diagram"
        style={{ width: '100%', display: 'block' }}
      >
        {rows.map((group, row) => {
          const y = row * (BAR + GAP)
          let x = LABEL
          return (
            <g key={row} data-row={row + 1}>
              <text
                x="0"
                y={y + BAR / 2}
                dominantBaseline="central"
                fontSize="13"
                fill="currentColor"
              >
                {group.times} {'\u{d7}'}
              </text>
              <rect
                x={LABEL}
                y={y}
                width={WIDTH - LABEL}
                height={BAR}
                fill="var(--mantine-color-default-hover)"
                stroke="var(--mantine-color-default-border)"
              />
              {group.pieces.map((piece, index) => {
                const width = piece.length * scale
                const left = x
                x += width
                return (
                  <g key={index} data-piece={trim(piece.length)}>
                    <rect
                      x={left}
                      y={y}
                      width={width}
                      height={BAR}
                      fill="var(--mantine-color-teal-light)"
                      stroke="var(--mantine-color-teal-outline)"
                    />
                    {/* A number only where there is room for it. */}
                    {width >= 8 * trim(piece.length).length + 6 && (
                      <text
                        x={left + width / 2}
                        y={y + BAR / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="12"
                        fill="currentColor"
                      >
                        {trim(piece.length)}
                      </text>
                    )}
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
      <Text size="xs" c="dimmed" mt={6}>
        {groups.length > MOST_ROWS
          ? `The first ${MOST_ROWS} of ${groups.length} ways of cutting. `
          : ''}
        Colored: the pieces. Gray: the cuts and the offcut. Drawn to scale, without the width of the
        cuts.
      </Text>
    </div>
  )
}

export default function CutListOptimizer() {
  return <StatsTool tool={tool}>{(result) => <Diagram result={result} />}</StatsTool>
}
