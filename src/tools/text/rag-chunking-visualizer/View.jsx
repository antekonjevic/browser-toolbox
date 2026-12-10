import { Group, Paper, Stack, Text } from '@mantine/core'
import { useId } from 'react'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import classes from './Chunks.module.css'
import * as tool from './tool.js'

// A very long text stays quick to draw; the JSON has every chunk.
const SHOWN = 400

const list = (numbers) =>
  numbers.length === 1
    ? `Chunk ${numbers[0]}`
    : `Chunks ${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`

/** How a stretch is painted: by turns for one chunk after the other, and apart where chunks share it. */
function tone(chunks) {
  if (chunks.length === 0) return undefined
  if (chunks.length > 1) return classes.shared
  return chunks[0] % 2 === 1 ? classes.odd : classes.even
}

/** The text with every chunk painted, and a number where each chunk starts. */
function Chunks({ result }) {
  const id = useId()
  if (!result || result.count === 0) return null
  const shown = []
  let started = 0
  for (const stretch of result.stretches) {
    const fresh = stretch.chunks.filter((number) => number > started)
    if (fresh.some((number) => number > SHOWN)) break
    started = Math.max(started, ...fresh)
    shown.push({ ...stretch, fresh })
  }
  return (
    <Stack gap="xs">
      <Text size="sm" fw={500} id={id}>
        The text, chunk by chunk
      </Text>
      <Paper
        withBorder
        p="md"
        role="region"
        aria-labelledby={id}
        // A long text scrolls, so the block must be reachable by keyboard.
        tabIndex={0}
        className={classes.text}
        data-output="chunks"
      >
        {shown.map((stretch, index) => (
          <span key={index}>
            {stretch.fresh.map((number) => (
              <span key={number} className={classes.badge} aria-hidden="true" data-start={number}>
                {number}
              </span>
            ))}
            <span
              className={tone(stretch.chunks)}
              title={stretch.chunks.length ? list(stretch.chunks) : undefined}
              data-chunks={stretch.chunks.join(' ')}
            >
              {stretch.text}
            </span>
          </span>
        ))}
        {result.count > SHOWN && (
          <Text size="sm" c="dimmed" mt="sm">
            …and {(result.count - SHOWN).toLocaleString('en-US')} more chunks. The JSON below has
            them all.
          </Text>
        )}
      </Paper>
      <Group gap="md">
        <Text size="xs" c="dimmed">
          <span className={`${classes.key} ${classes.odd}`} />
          <span className={`${classes.key} ${classes.even}`} />
          One chunk after the other, numbered where each starts
        </Text>
        <Text size="xs" c="dimmed">
          <span className={`${classes.key} ${classes.shared}`} />
          Underlined: in two or more chunks (the overlap)
        </Text>
        <Text size="xs" c="dimmed">
          Sizes are in {result.unit}, without the white space at the ends of a chunk
        </Text>
      </Group>
    </Stack>
  )
}

export default function RagChunkingVisualizer() {
  return <StatsTool tool={tool}>{(result) => <Chunks result={result} />}</StatsTool>
}
