import { Button, Group, Stack, Text } from '@mantine/core'
import { IconDownload, IconKey } from '@tabler/icons-react'
import { useState } from 'react'
import { downloadText } from '#toolkit/download.js'
import { initialFieldState } from '#toolkit/fields.js'
import { FormFields } from '#toolkit/FormFields.jsx'
import { formStatus } from '#toolkit/FormTool.jsx'
import { OutputBox, ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { dkimRecord, fields, generateKeyPair } from './tool.js'

/** The record for the form as it is now, or the reason there is none. */
function readRecord(values, keys) {
  try {
    return { record: dkimRecord({ ...values, publicKey: keys.publicKey }) }
  } catch (error) {
    // A ToolError is about what was typed; anything else is a bug worth seeing.
    if (error?.name !== 'ToolError') console.error(error)
    return { error }
  }
}

export default function DkimRecordGenerator() {
  const [state, setState] = useState(() => initialFieldState(fields))
  // The key pair stays while the domain and selector are edited.
  const [keys, setKeys] = useState(null)
  const [busy, setBusy] = useState(false)
  const { values, shown, ready } = formStatus(fields, state)

  const change = (next) => {
    // A pair of another size is another pair.
    if (next.bits !== state.bits) setKeys(null)
    setState(next)
  }
  const generate = async () => {
    setBusy(true)
    try {
      setKeys(await generateKeyPair(values.bits))
    } finally {
      setBusy(false)
    }
  }

  const { record, error } = ready && keys ? readRecord(values, keys) : {}

  return (
    <ToolFrame>
      <FormFields fields={shown} state={state} onChange={change} />
      <Group gap="xs">
        <Button
          leftSection={<IconKey size={16} />}
          onClick={generate}
          disabled={!ready}
          loading={busy}
        >
          {keys ? 'Generate a new key pair' : 'Generate key pair'}
        </Button>
      </Group>
      <ToolMessage error={error} />
      <div aria-live="polite">
        {record && (
          <Stack gap="md">
            <Text size="sm">
              Add a TXT record with this name and value at your DNS host, and give the private key
              to the server that sends your mail.
            </Text>
            <OutputBox
              label="Name of the TXT record"
              value={record.name}
              minRows={1}
              copyName="name"
            />
            <OutputBox label="Value of the TXT record" value={record.value} copyName="value" />
            <OutputBox
              label="Value in quoted parts, for zone files and hosts with a 255-character limit"
              value={record.quoted}
              copyName="value in parts"
            />
            <OutputBox
              label="Private key (keep it secret)"
              value={keys.privateKey}
              copyName="private key"
              actions={
                <Button
                  variant="default"
                  leftSection={<IconDownload size={16} />}
                  onClick={() =>
                    downloadText(
                      keys.privateKey,
                      `${record.name}.private.pem`,
                      'application/x-pem-file',
                    )
                  }
                >
                  Download private key
                </Button>
              }
            />
          </Stack>
        )}
      </div>
    </ToolFrame>
  )
}
