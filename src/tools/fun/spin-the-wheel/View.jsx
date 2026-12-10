import { Button, Group, Stack, Switch, Text, Textarea } from '@mantine/core'
import { useReducedMotion } from '@mantine/hooks'
import { useEffect, useRef, useState } from 'react'
import { cryptoRandom } from '#lib/crypto/random.js'
import { listItems } from '#lib/text/lists.js'
import { ToolFrame } from '#toolkit/parts.jsx'
import { SAMPLE, SPIN_MS, labelSize, removeEntry, slices, spin, wheelProblem } from './tool.js'

function Wheel({ entries, rotation, moving }) {
  return (
    <svg
      viewBox="-106 -114 212 220"
      role="img"
      aria-label={`Wheel with ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`}
      style={{ display: 'block', width: '100%', maxWidth: 420, margin: '0 auto' }}
    >
      <g
        data-wheel
        data-rotation={rotation}
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: moving ? `transform ${SPIN_MS}ms cubic-bezier(0.2, 0.7, 0.1, 1)` : 'none',
        }}
      >
        {slices(entries).map((slice, i) => (
          <g key={i}>
            <path d={slice.path} fill={slice.color} stroke="#fff" strokeWidth="0.6" />
            <text
              x="94"
              transform={`rotate(${slice.turn})`}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={labelSize(entries.length)}
              fill="#1a1a1a"
            >
              {slice.label}
            </text>
          </g>
        ))}
      </g>
      {/* The pointer: whatever is under it when the wheel stops has won. */}
      <path d="M-8 -113H8L0 -96Z" fill="currentColor" stroke="#fff" strokeWidth="1" />
    </svg>
  )
}

export default function SpinTheWheel() {
  const [text, setText] = useState(SAMPLE)
  const [remove, setRemove] = useState(false)
  const [wheel, setWheel] = useState({ rotation: 0, moving: false })
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState(null)
  const still = useReducedMotion()
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const entries = listItems(text)
  const problem = wheelProblem(entries)

  const start = () => {
    const drawn = spin(entries.length, wheel.rotation, cryptoRandom())
    const name = entries[drawn.winner]
    setWheel({ rotation: drawn.rotation, moving: !still })
    setSpinning(true)
    setWinner(null)
    timer.current = setTimeout(
      () => {
        setSpinning(false)
        setWinner(name)
        if (remove) {
          // The wheel is laid out again without the winner.
          setText(removeEntry(text, drawn.winner))
          setWheel({ rotation: 0, moving: false })
        }
      },
      still ? 0 : SPIN_MS,
    )
  }

  return (
    <ToolFrame>
      <Textarea
        label="Entries (one per line)"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        disabled={spinning}
        autosize
        minRows={4}
        maxRows={12}
      />
      <Switch
        label="Take the winner off the wheel after each spin"
        checked={remove}
        onChange={(event) => setRemove(event.currentTarget.checked)}
      />
      {problem ? (
        <Text c="var(--mantine-color-error)" size="sm" data-tool-error>
          {problem}
        </Text>
      ) : (
        <Wheel entries={entries} rotation={wheel.rotation} moving={wheel.moving} />
      )}
      <Group justify="center">
        <Button size="md" onClick={start} disabled={spinning || problem !== ''}>
          {spinning ? 'Spinning…' : 'Spin'}
        </Button>
      </Group>
      <Stack gap={0} align="center" aria-live="polite" mih="4rem">
        {winner !== null && (
          <>
            <Text size="sm" c="dimmed">
              The wheel landed on
            </Text>
            <Text
              size="1.75rem"
              fw={700}
              ta="center"
              data-output="winner"
              style={{ overflowWrap: 'anywhere' }}
            >
              {winner}
            </Text>
          </>
        )}
      </Stack>
    </ToolFrame>
  )
}
