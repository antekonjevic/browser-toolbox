import { Button, Group, Text } from '@mantine/core'
import { useMemo, useState } from 'react'
import { cryptoRandom } from '#lib/crypto/random.js'
import { Field } from '#toolkit/Fields.jsx'
import { ToolFrame } from '#toolkit/parts.jsx'
import { SliderField } from '#toolkit/SliderField.jsx'
import { useTick } from '#toolkit/useTick.js'
import { useToolResult } from '#toolkit/useToolResult.js'
import classes from './Sorting.module.css'
import {
  ALGORITHM_FIELD,
  ORDER_FIELD,
  SPEEDS,
  sortSteps,
  startValues,
  stateAt,
  stepText,
} from './tool.js'

// The page is drawn again at most this often, however fast the sorting goes.
const FRAME_MS = 25
const NONE = []

export default function SortingAlgorithmVisualizer() {
  const [algorithm, setAlgorithm] = useState(ALGORITHM_FIELD.default)
  const [order, setOrder] = useState(ORDER_FIELD.default)
  const [size, setSize] = useState(30)
  const [speed, setSpeed] = useState(3)
  const [round, setRound] = useState(0)
  // How far the sorting is, for which row: a change of settings starts from the beginning.
  const [saved, setSaved] = useState({ key: '', position: 0, playing: false })

  // The row is drawn in the browser, after the page is there.
  const drawn = useToolResult(
    () => startValues(size, order, cryptoRandom()),
    `${size} ${order} ${round}`,
  )
  const values = drawn.value ?? NONE
  const key = `${algorithm} ${drawn.key}`
  const { position, playing } = saved.key === key ? saved : { position: 0, playing: false }
  const steps = useMemo(() => sortSteps(algorithm, values), [algorithm, values])
  const state = stateAt(values, steps, position)
  const done = values.length > 0 && position === steps.length

  const go = (to, play) => {
    const next = Math.min(steps.length, to)
    setSaved({ key, position: next, playing: play && next < steps.length })
  }
  const perSecond = SPEEDS[speed]
  const every = Math.max(FRAME_MS, 1000 / perSecond)
  // Counted on from the newest position: ticks can come faster than the page is drawn.
  useTick(playing, every, () =>
    setSaved((current) => {
      const next = Math.min(steps.length, current.position + Math.round((perSecond * every) / 1000))
      return { key, position: next, playing: next < steps.length }
    }),
  )

  return (
    <ToolFrame>
      <Group align="flex-end" gap="md">
        <Field field={ALGORITHM_FIELD} value={algorithm} onChange={setAlgorithm} />
        <Field field={ORDER_FIELD} value={order} onChange={setOrder} />
      </Group>
      <Group gap="xl">
        <SliderField
          label="Number of bars"
          text={`${size} bars`}
          value={size}
          onChange={setSize}
          min={5}
          max={100}
          step={5}
        />
        <SliderField
          label="Speed"
          text={`${perSecond} steps a second`}
          value={speed}
          onChange={setSpeed}
          min={0}
          max={SPEEDS.length - 1}
        />
      </Group>
      <div
        className={`${classes.bars} ${done ? classes.sorted : ''}`}
        role="img"
        aria-label={`${values.length} bars, ${done ? 'sorted' : 'being sorted'}`}
        data-output="bars"
        data-sorted={done || undefined}
      >
        {state.row.map((value, at) => (
          <div
            key={at}
            className={`${classes.bar} ${state.touched.includes(at) ? classes[state.kind] : ''}`}
            data-value={value}
            style={{ height: `${(value / values.length) * 100}%` }}
          />
        ))}
      </div>
      <Group gap="xs">
        <Button onClick={() => go(position, !playing)} disabled={done || values.length === 0}>
          {playing ? 'Pause' : position > 0 && !done ? 'Resume' : 'Play'}
        </Button>
        <Button
          variant="default"
          onClick={() => go(position + 1, false)}
          disabled={done || playing}
        >
          Step
        </Button>
        <Button variant="default" onClick={() => go(0, false)} disabled={position === 0}>
          Back to the start
        </Button>
        <Button variant="default" onClick={() => setRound(round + 1)}>
          New values
        </Button>
      </Group>
      <Text size="sm" ff="monospace" data-output="counts">
        Step {position} of {steps.length} · {state.comparisons} comparisons · {state.writes} writes
      </Text>
      <Text
        size="sm"
        c="dimmed"
        aria-live={playing ? 'off' : 'polite'}
        data-output="status"
        mih="1.55em"
      >
        {done
          ? `Sorted with ${state.comparisons} comparisons and ${state.writes} writes.`
          : stepText(steps[position - 1])}
      </Text>
    </ToolFrame>
  )
}
