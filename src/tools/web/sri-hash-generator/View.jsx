import { Stack, Text, TextInput, Textarea } from '@mantine/core'
import { useState } from 'react'
import { Field } from '#toolkit/Fields.jsx'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { formatSize } from '#toolkit/format.js'
import { OutputBox, ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { useFileResult } from '#toolkit/useFileResult.js'
import { useToolResult } from '#toolkit/useToolResult.js'
import { ALGORITHM_FIELD, KIND_FIELD, kindOf, readFile, tag, textIntegrity } from './tool.js'

const size = (text) => new TextEncoder().encode(text).length

export default function SriHashGenerator() {
  const [text, setText] = useState('')
  const [algorithm, setAlgorithm] = useState(ALGORITHM_FIELD.default)
  const [kind, setKind] = useState(KIND_FIELD.default)
  const [url, setUrl] = useState('')
  const {
    value: file,
    error,
    load,
  } = useFileResult(async (chosen) => {
    const read = await readFile(chosen)
    // The file takes the place of a pasted text.
    setText('')
    setKind(kindOf(read.name))
    return read
  })
  const pasted = useToolResult(() => (text ? textIntegrity(text) : undefined), text)

  // What was given last counts: typing after choosing a file goes back to the text.
  const source = text
    ? { name: '', label: 'Pasted text', size: size(text), values: pasted.value }
    : file && { ...file, label: file.name }
  const integrity = source?.values?.[algorithm] ?? ''

  return (
    <ToolFrame>
      <FileDrop
        onFile={load}
        hint="Drop the script or style sheet here, or choose it. It stays in your browser."
      />
      <Textarea
        label="Or paste its content"
        description="A pasted text is hashed as UTF-8 with Unix line ends. If the file on the server differs by a single byte, such as Windows line ends or a last line break, browsers refuse it: choosing the file is the sure way."
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        autosize
        minRows={3}
        maxRows={12}
        spellCheck={false}
        autoComplete="off"
        styles={{ input: { fontFamily: 'var(--mantine-font-family-monospace)' } }}
      />
      <ToolMessage error={text ? pasted.error : error} />
      {source && (
        <Stack gap="md">
          <Text size="sm" data-output="info" style={{ overflowWrap: 'anywhere' }}>
            <Text span fw={600}>
              {source.label}
            </Text>
            , {formatSize(source.size)}
          </Text>
          <Field field={ALGORITHM_FIELD} value={algorithm} onChange={setAlgorithm} />
          <OutputBox label="Integrity value" value={integrity} minRows={2} />
          <TextInput
            label="Address of the file, as the page loads it"
            placeholder="https://cdn.example.com/app.js"
            value={url}
            onChange={(event) => setUrl(event.currentTarget.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <Field field={KIND_FIELD} value={kind} onChange={setKind} />
          <OutputBox
            label="Tag"
            value={integrity && tag({ integrity, url, kind, name: source.name })}
            minRows={3}
          />
        </Stack>
      )}
    </ToolFrame>
  )
}
