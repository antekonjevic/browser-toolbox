import { Stack, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { Field } from '#toolkit/Fields.jsx'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { formatSize } from '#toolkit/format.js'
import { OutputBox, ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { useFileResult } from '#toolkit/useFileResult.js'
import { ENCODING_FIELD, dataUri, readFile } from './tool.js'

export default function DataUriGenerator() {
  const [type, setType] = useState('')
  const [encoding, setEncoding] = useState(ENCODING_FIELD.default)
  const {
    value: file,
    error,
    load,
  } = useFileResult(async (chosen) => {
    const read = await readFile(chosen)
    setType(read.type)
    return read
  })

  let uri = ''
  let problem = null
  if (file) {
    try {
      uri = dataUri(file.bytes, type, encoding)
    } catch (caught) {
      problem = caught
    }
  }

  return (
    <ToolFrame>
      <FileDrop
        onFile={load}
        hint="Drop a file here, paste one, or choose a file. It stays in your browser."
        acceptPaste
      />
      <ToolMessage error={error} />
      {file && (
        <Stack gap="md">
          <div data-output="info">
            <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
              {file.name}
            </Text>
            <Text size="sm">
              {formatSize(file.bytes.length)}
              {uri && `, ${formatSize(uri.length)} as a data URI`}
            </Text>
          </div>
          <TextInput
            label="MIME type"
            description="Taken from the name of the file; change it when it is wrong"
            value={type}
            onChange={(event) => setType(event.currentTarget.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <Field field={ENCODING_FIELD} value={encoding} onChange={setEncoding} />
          <ToolMessage error={problem} />
          <OutputBox label="Data URI" value={uri} />
        </Stack>
      )}
    </ToolFrame>
  )
}
