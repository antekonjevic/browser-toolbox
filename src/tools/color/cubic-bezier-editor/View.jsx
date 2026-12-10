import { Button, Group, Stack, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { PreviewTool } from '#toolkit/PreviewTool.jsx'
import * as tool from './tool.js'

// The drawing: time runs to the right over 200 units, progress runs up over
// 200, with room above and below for curves that overshoot.
const SIZE = 200
const ROOM = 80
const toX = (x) => x * SIZE
const toY = (y) => ROOM + (1 - y) * SIZE

function curveOf(text) {
  try {
    return tool.readCurve(text)
  } catch {
    return null
  }
}

/** The curve as a drawing with two handles to drag, its numbers, and the named curves. */
function CurveField({ field, value, error, onChange }) {
  // Which handle is being dragged: 0 or 1, or null.
  const [dragged, setDragged] = useState(null)
  const curve = curveOf(value)

  const move = (event) => {
    if (dragged === null) return
    const box = event.currentTarget.ownerSVGElement.getBoundingClientRect()
    const scale = (SIZE + 2 * ROOM) / box.height
    const x = Math.min(1, Math.max(0, ((event.clientX - box.left) * scale - ROOM) / SIZE))
    const y = 1 - ((event.clientY - box.top) * scale - ROOM) / SIZE
    const next = [...curve]
    next[dragged * 2] = x
    next[dragged * 2 + 1] = Math.min(1.4, Math.max(-0.4, y))
    onChange(tool.curveText(next))
  }
  const handle = (index) => ({
    r: 9,
    style: { cursor: 'grab', touchAction: 'none' },
    'data-handle': index + 1,
    onPointerDown: (event) => {
      setDragged(index)
      event.currentTarget.setPointerCapture?.(event.pointerId)
    },
    onPointerMove: move,
    onPointerUp: () => setDragged(null),
  })

  return (
    <Stack gap="xs">
      <Group align="flex-start" gap="lg">
        <svg
          viewBox={`${-ROOM} 0 ${SIZE + 2 * ROOM} ${SIZE + 2 * ROOM}`}
          width={260}
          height={260}
          aria-hidden="true"
          data-output="curve"
          style={{
            maxWidth: '100%',
            borderRadius: 8,
            border: '1px solid var(--mantine-color-default-border)',
            background: 'var(--mantine-color-default-hover)',
          }}
        >
          <rect
            x={0}
            y={ROOM}
            width={SIZE}
            height={SIZE}
            fill="none"
            stroke="var(--mantine-color-default-border)"
          />
          <line
            x1={0}
            y1={toY(0)}
            x2={SIZE}
            y2={toY(1)}
            stroke="var(--mantine-color-dimmed)"
            strokeDasharray="4 4"
          />
          {curve && (
            <>
              <line
                x1={0}
                y1={toY(0)}
                x2={toX(curve[0])}
                y2={toY(curve[1])}
                stroke="var(--mantine-color-dimmed)"
              />
              <line
                x1={SIZE}
                y1={toY(1)}
                x2={toX(curve[2])}
                y2={toY(curve[3])}
                stroke="var(--mantine-color-dimmed)"
              />
              <path
                d={`M0 ${toY(0)} C${toX(curve[0])} ${toY(curve[1])} ${toX(curve[2])} ${toY(curve[3])} ${SIZE} ${toY(1)}`}
                fill="none"
                stroke="var(--mantine-primary-color-filled)"
                strokeWidth={4}
                strokeLinecap="round"
              />
              <circle
                cx={toX(curve[0])}
                cy={toY(curve[1])}
                fill="var(--mantine-color-pink-6)"
                {...handle(0)}
              />
              <circle
                cx={toX(curve[2])}
                cy={toY(curve[3])}
                fill="var(--mantine-color-teal-6)"
                {...handle(1)}
              />
            </>
          )}
        </svg>
        <Stack gap="xs" style={{ flex: 1, minWidth: 220 }}>
          <TextInput
            label={field.label}
            description="Drag the two handles, or type the numbers. Time runs to the right and progress runs up."
            error={error}
            value={value}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onChange(event.currentTarget.value)}
          />
          <Text size="sm" fw={500} id="curve-presets">
            Start from
          </Text>
          <Group gap={6} role="group" aria-labelledby="curve-presets">
            {tool.PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="default"
                size="compact-sm"
                onClick={() => onChange(tool.curveText(preset.curve))}
              >
                {preset.label}
              </Button>
            ))}
          </Group>
        </Stack>
      </Group>
    </Stack>
  )
}

export default function CubicBezierEditor() {
  return <PreviewTool tool={tool} fieldTypes={{ text: CurveField }} />
}
