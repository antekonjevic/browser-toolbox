import { SimpleGrid, Text, Textarea } from '@mantine/core'
import { useMounted } from '@mantine/hooks'
import { useDeferredValue, useState } from 'react'
import { ToolFrame } from '../../components/tool/parts.jsx'
import { formatNumber } from '../../lib/format.js'
import { WORDS_PER_MINUTE, countText } from './tool.js'

const stats = [
  ['words', 'Words'],
  ['characters', 'Characters'],
  ['charactersWithoutSpaces', 'Without spaces'],
  ['sentences', 'Sentences'],
  ['lines', 'Lines'],
]

// Shown before the page is interactive, so tool code never runs during the build.
const NOTHING = {
  words: 0,
  characters: 0,
  charactersWithoutSpaces: 0,
  sentences: 0,
  lines: 0,
  readingMinutes: 0,
}

export default function WordCounter() {
  const [text, setText] = useState('')
  // Typing stays smooth in very long texts: counting can lag a keystroke behind.
  const deferred = useDeferredValue(text)
  const counts = useMounted() ? countText(deferred) : NOTHING

  return (
    <ToolFrame>
      <Textarea
        label="Text"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        autosize
        minRows={8}
        maxRows={20}
      />
      <SimpleGrid component="dl" cols={{ base: 2, sm: 3 }} spacing="md" m={0}>
        {stats.map(([id, label]) => (
          <div key={id}>
            <Text component="dt" size="sm" c="dimmed">
              {label}
            </Text>
            <Text component="dd" m={0} size="xl" fw={600} data-output={id}>
              {formatNumber(counts[id])}
            </Text>
          </div>
        ))}
        <div>
          <Text component="dt" size="sm" c="dimmed">
            Reading time
          </Text>
          <Text component="dd" m={0} size="xl" fw={600} data-output="readingMinutes">
            {counts.readingMinutes === 1 ? '1 minute' : `${counts.readingMinutes} minutes`}
          </Text>
        </div>
      </SimpleGrid>
      <Text size="sm" c="dimmed">
        Reading time assumes {WORDS_PER_MINUTE} words per minute.
      </Text>
    </ToolFrame>
  )
}
