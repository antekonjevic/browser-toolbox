import { Button, Group, SimpleGrid, Text, TextInput } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { cryptoRandom } from '#lib/crypto/random.js'
import { Field } from '#toolkit/Fields.jsx'
import { ToolFrame } from '#toolkit/parts.jsx'
import { useTick } from '#toolkit/useTick.js'
import { useToolResult } from '#toolkit/useToolResult.js'
import {
  DURATION_FIELD,
  PAGE,
  WORD_COUNT,
  drawWords,
  scoreTest,
  splitTyped,
  wordStates,
} from './tool.js'

const STYLES = {
  right: { color: 'var(--mantine-color-dimmed)' },
  wrong: { color: 'var(--mantine-color-error)', textDecoration: 'line-through' },
  current: { fontWeight: 700, textDecoration: 'underline' },
  slip: { fontWeight: 700, textDecoration: 'underline wavy', color: 'var(--mantine-color-error)' },
  ahead: undefined,
}

const RESULTS = [
  { id: 'wpm', label: 'Words per minute' },
  { id: 'accuracy', label: 'Accuracy', suffix: '%' },
  { id: 'raw', label: 'Raw speed' },
  { id: 'correct', label: 'Correct words' },
  { id: 'wrong', label: 'Wrong words' },
]

const FRESH = { phase: 'ready', startedAt: 0, finished: [], pending: '', score: null }

export default function TypingTest() {
  const [duration, setDuration] = useState(DURATION_FIELD.default)
  const [round, setRound] = useState(0)
  const [test, setTest] = useState(FRESH)
  const [now, setNow] = useState(0)
  const input = useRef(null)
  // The words are drawn in the browser, after the page is there.
  const words =
    useToolResult(() => drawWords(WORD_COUNT, cryptoRandom()), String(round)).value ?? []
  const seconds = Number(duration)

  const finish = (state, length) =>
    setTest({
      ...state,
      phase: 'done',
      score: scoreTest(words, state.finished, state.pending, length),
    })

  useTick(test.phase === 'running', 100, () => {
    const at = Date.now()
    setNow(at)
    if (at - test.startedAt >= seconds * 1000) finish(test, seconds)
  })

  const type = (text) => {
    const at = Date.now()
    const started = test.phase === 'running' ? test.startedAt : at
    const { finished, pending } = splitTyped(text)
    const next = {
      ...test,
      phase: 'running',
      startedAt: started,
      finished: [...test.finished, ...finished],
      pending,
    }
    setNow(at)
    // Every word typed before the time is up: the test ends early.
    if (next.finished.length >= words.length) finish(next, Math.max(1, (at - started) / 1000))
    else setTest(next)
  }

  const restart = () => {
    setTest(FRESH)
    setRound(round + 1)
  }
  // A new test is ready to be typed: the field can take the keys again by then.
  useEffect(() => {
    if (round > 0) input.current.focus()
  }, [round])

  const left =
    test.phase === 'running'
      ? Math.max(0, Math.ceil(seconds - (now - test.startedAt) / 1000))
      : seconds
  const first = Math.floor(test.finished.length / PAGE) * PAGE
  const states = wordStates(words, test.finished, test.pending)

  return (
    <ToolFrame>
      {test.phase === 'ready' && (
        <Field field={DURATION_FIELD} value={duration} onChange={setDuration} />
      )}
      <Text size="sm" c="dimmed">
        The clock starts with your first key. Press the space bar after each word.
      </Text>
      <Text
        component="p"
        m={0}
        p="sm"
        size="lg"
        ff="monospace"
        lh={1.9}
        mih="9rem"
        data-output="words"
        style={{
          border: '1px solid var(--mantine-color-default-border)',
          borderRadius: 'var(--mantine-radius-sm)',
        }}
      >
        {words.slice(first, first + PAGE).map((word, i) => (
          <span key={first + i}>
            <span data-word={states[first + i]} style={STYLES[states[first + i]]}>
              {word}
            </span>{' '}
          </span>
        ))}
      </Text>
      <TextInput
        ref={input}
        label="Type the words here"
        value={test.pending}
        onChange={(event) => type(event.currentTarget.value)}
        disabled={test.phase === 'done' || words.length === 0}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
      />
      <Group justify="space-between">
        <Text fw={600} ff="monospace" role="timer" aria-live="off" data-output="time">
          {test.phase === 'done' ? 'Time is up' : `${left} s left`}
        </Text>
        <Button variant="default" onClick={restart}>
          New test
        </Button>
      </Group>
      <div aria-live="polite">
        {test.score && (
          <SimpleGrid cols={{ base: 2, sm: 5 }} data-output="score">
            {RESULTS.map(({ id, label, suffix = '' }) => (
              <div key={id}>
                <Text size="sm" c="dimmed">
                  {label}
                </Text>
                <Text size="xl" fw={700} data-output={id}>
                  {test.score[id]}
                  {suffix}
                </Text>
              </div>
            ))}
          </SimpleGrid>
        )}
      </div>
    </ToolFrame>
  )
}
