import { Button, Group, Progress, Stack, Text, TextInput } from '@mantine/core'
import { useRef, useState } from 'react'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { formatSize } from '#toolkit/format.js'
import { FormField } from '#toolkit/FormFields.jsx'
import { CopyResult, ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { HASHES_FIELD, compareHash, hashFile } from './tool.js'

const mono = { input: { fontFamily: 'var(--mantine-font-family-monospace)' } }
const IDLE = { file: null, results: null, error: null, done: 0, busy: false }

export default function FileHashGenerator() {
  const [chosen, setChosen] = useState(HASHES_FIELD.default)
  const [expected, setExpected] = useState('')
  const [job, setJob] = useState(IDLE)
  // Only the run that was started last may show its progress and its result.
  const latest = useRef(0)

  async function start(file, hashes) {
    const turn = ++latest.current
    const alive = () => turn === latest.current
    setJob({ ...IDLE, file, busy: true })
    try {
      const results = await hashFile(file, hashes, {
        alive,
        onProgress: (done) => setJob((now) => ({ ...now, done })),
      })
      if (results) setJob((now) => ({ ...now, results, busy: false }))
    } catch (error) {
      if (!alive()) return
      // A ToolError is about the file or the choice; anything else is a bug worth seeing.
      if (error?.name !== 'ToolError') console.error(error)
      setJob((now) => ({ ...now, error, busy: false }))
    }
  }
  const stop = () => {
    latest.current++
    setJob((now) => ({ ...now, busy: false }))
  }
  const choose = (hashes) => {
    setChosen(hashes)
    if (job.file) start(job.file, hashes)
  }

  const { file, results, busy } = job
  const verdict = results && compareHash(expected, results)
  const share = file && file.size > 0 ? Math.floor((job.done / file.size) * 100) : 0

  return (
    <ToolFrame>
      <FileDrop
        onFile={(next) => start(next, chosen)}
        hint="Drop a file here, or choose one. It is read on your device, a piece at a time, so a large file works too."
      />
      <FormField field={HASHES_FIELD} value={chosen} onChange={choose} />
      {file && (
        <Text fw={600} style={{ overflowWrap: 'anywhere' }} data-output="name">
          {file.name} ({formatSize(file.size)})
        </Text>
      )}
      {busy && (
        <Stack gap="xs">
          <Progress value={share} aria-label="How much of the file is read" />
          <Group gap="md">
            <Text size="sm" data-output="progress">
              Reading the file: {share}%
            </Text>
            <Button variant="default" size="xs" onClick={stop}>
              Stop
            </Button>
          </Group>
        </Stack>
      )}
      {file && !busy && !results && !job.error && (
        <Text size="sm" c="dimmed" data-output="stopped">
          Stopped. Choose the file again, or change the hashes, to start over.
        </Text>
      )}
      <Stack gap="sm" aria-live="polite">
        {results?.map(({ id, name, hex }) => (
          <Group key={id} gap="xs" align="flex-end" wrap="nowrap">
            <TextInput
              label={name}
              value={hex}
              readOnly
              styles={mono}
              style={{ flex: 1, minWidth: 0 }}
              data-output={id}
            />
            <CopyResult value={hex} name={`the ${name} hash`} />
          </Group>
        ))}
      </Stack>
      <ToolMessage error={job.error} />
      <TextInput
        label="Expected hash (optional)"
        description="Paste the hash the download page shows, to see whether your file is the same"
        value={expected}
        onChange={(event) => setExpected(event.currentTarget.value)}
        styles={mono}
        spellCheck={false}
        autoComplete="off"
      />
      <div aria-live="polite">
        {verdict && (
          <Text
            fw={600}
            c={verdict.match ? 'var(--mantine-color-green-text)' : 'var(--mantine-color-error)'}
            data-output="verdict"
            data-match={verdict.match}
          >
            {verdict.text}
          </Text>
        )}
      </div>
    </ToolFrame>
  )
}
