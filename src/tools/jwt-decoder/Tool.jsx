import { SimpleGrid, Stack, Text, Textarea, Title } from '@mantine/core'
import { useMemo, useState } from 'react'
import {
  ExampleBlock,
  OutputBox,
  Sample,
  ToolFrame,
  ToolMessage,
} from '../../components/tool/parts.jsx'
import { decodeJwt } from '../../lib/jwt.js'
import { ToolError } from '../../lib/tool-error.js'
import { claimTimes, SAMPLE, tokenStatus } from './tool.js'

function decode(input) {
  if (input.trim() === '') return {}
  try {
    return { token: decodeJwt(input) }
  } catch (error) {
    if (error instanceof ToolError) return { error }
    throw error
  }
}

const json = (value) => JSON.stringify(value, null, 2)

function Decoded({ token, now }) {
  const status = tokenStatus(token.payload, now)
  const times = claimTimes(token.payload, now)
  const alg = token.header.alg
  return (
    <Stack gap="md" data-output="token">
      <div>
        <Text fw={600} c={status.expired ? 'var(--mantine-color-error)' : undefined}>
          {status.text}
        </Text>
        <Text size="sm" c="dimmed">
          {alg === 'none' || token.signature === ''
            ? 'This token is not signed.'
            : `Signed with ${alg ?? 'an unnamed algorithm'}. The signature is not checked here: that needs the secret or public key.`}
        </Text>
      </div>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <OutputBox label="Header" value={json(token.header)} />
        <OutputBox
          label={token.payload === null ? 'Payload (not JSON)' : 'Payload'}
          value={token.payload === null ? token.payloadText : json(token.payload)}
        />
      </SimpleGrid>
      {times.length > 0 && (
        <section aria-labelledby="jwt-times">
          <Title order={2} size="h5" id="jwt-times" mb="xs">
            Times
          </Title>
          <Stack component="dl" gap="xs" m={0}>
            {times.map((time) => (
              <div key={time.claim} data-claim={time.claim}>
                <Text component="dt" size="sm" fw={500}>
                  {time.label} ({time.claim})
                </Text>
                <Text component="dd" m={0} size="sm">
                  {time.utc}, {time.relative}
                  <br />
                  <Text span size="sm" c="dimmed">
                    Your time: {time.local}
                  </Text>
                </Text>
              </div>
            ))}
          </Stack>
        </section>
      )}
      {token.signature && <Sample label="Signature (base64url)">{token.signature}</Sample>}
    </Stack>
  )
}

export default function JwtDecoder() {
  const [input, setInput] = useState('')
  // The time the token was pasted: "expires in 2 hours" is relative to it.
  const [now, setNow] = useState(0)
  const { token, error } = useMemo(() => decode(input), [input])

  const show = (value) => {
    setInput(value)
    setNow(Date.now())
  }

  return (
    <ToolFrame>
      <Textarea
        label="JWT"
        value={input}
        onChange={(event) => show(event.currentTarget.value)}
        autosize
        minRows={3}
        maxRows={10}
        spellCheck={false}
        styles={{ input: { fontFamily: 'var(--mantine-font-family-monospace)' } }}
      />
      <ToolMessage error={error} />
      {token && <Decoded token={token} now={now} />}
      <ExampleBlock onTry={() => show(SAMPLE)}>
        <Sample label="A token signed with HS256">{SAMPLE}</Sample>
      </ExampleBlock>
    </ToolFrame>
  )
}
