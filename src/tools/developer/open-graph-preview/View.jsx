import { Box, Group, List, Paper, Stack, Table, Text, Title } from '@mantine/core'
import { IconPhoto } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { FileDrop } from '#toolkit/FileDrop.jsx'
import { formatSize } from '#toolkit/format.js'
import { FormTool } from '#toolkit/FormTool.jsx'
import { ToolMessage } from '#toolkit/parts.jsx'
import { ToolError } from '#toolkit/tool-error.js'
import * as tool from './tool.js'

/**
 * Where the picture goes. It is never loaded from its address: this page does
 * not contact other sites. With `file`, a picture the user chose from their
 * own computer, it is shown cut to the shape of the card.
 */
function Picture({ address, wide, file, onSize, onBroken }) {
  const shape = {
    aspectRatio: wide ? '1.91 / 1' : '1 / 1',
    width: wide ? '100%' : 120,
    flexShrink: 0,
    overflow: 'hidden',
  }
  if (address && file) {
    return (
      <Box bg="var(--mantine-color-default-hover)" style={shape} data-output="image">
        <img
          src={file.url}
          alt={`${file.name}, cut as this card cuts it`}
          style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
          onLoad={(event) =>
            onSize({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })
          }
          onError={onBroken}
        />
      </Box>
    )
  }
  return (
    <Box
      bg="var(--mantine-color-default-hover)"
      p="sm"
      style={{ ...shape, display: 'grid', placeItems: 'center' }}
      data-output="image"
    >
      <Stack align="center" gap={4}>
        <IconPhoto size={28} aria-hidden />
        <Text size="xs" ta="center" style={{ overflowWrap: 'anywhere' }}>
          {address ?? 'No picture'}
        </Text>
      </Stack>
    </Box>
  )
}

function Card({ id, name, card, wide, picture }) {
  const words = (
    <Stack gap={2} p="sm" style={{ minWidth: 0 }}>
      <Text size="xs" c="dimmed" tt="uppercase" data-output="site">
        {card.site ?? 'the address of the page'}
      </Text>
      <Text fw={600} lineClamp={2} data-output="title">
        {card.title ?? 'No title'}
      </Text>
      {card.description && (
        <Text size="sm" c="dimmed" lineClamp={2} data-output="description">
          {card.description}
        </Text>
      )}
    </Stack>
  )
  return (
    <Stack gap="xs">
      <Text size="sm" fw={500} id={`og-${id}`}>
        {name}
      </Text>
      <Paper
        withBorder
        maw={520}
        role="group"
        aria-labelledby={`og-${id}`}
        style={{ overflow: 'hidden' }}
        data-output={id}
      >
        {wide ? (
          <>
            <Picture address={card.image} wide {...picture} />
            {words}
          </>
        ) : (
          <Group wrap="nowrap" gap={0} align="stretch">
            <Picture address={card.image} {...picture} />
            {words}
          </Group>
        )}
      </Paper>
    </Stack>
  )
}

/** The file of the picture, chosen by hand, and what its size and shape mean for the cards. */
function PictureCheck({ file, size, error, onFile }) {
  const advice = file && size ? tool.pictureAdvice({ ...size, ...file }) : null
  return (
    <Stack gap="xs">
      <Title order={3} size="h5">
        The picture
      </Title>
      <FileDrop
        onFile={onFile}
        accept="image/*"
        buttonLabel="Choose the picture"
        hint="The picture is not loaded from its address. Drop its file here, or choose it, to see how the cards cut it and whether its size fits."
      />
      <ToolMessage error={error} />
      {advice && (
        <div data-output="picture">
          <Text size="sm" fw={600} style={{ overflowWrap: 'anywhere' }}>
            {file.name}: {size.width} × {size.height} pixels, {formatSize(file.bytes)}
          </Text>
          {advice.length === 0 ? (
            <Text size="sm">Its size and shape are what the cards ask for.</Text>
          ) : (
            <List size="sm" spacing={4}>
              {advice.map((line) => (
                <List.Item key={line}>{line}</List.Item>
              ))}
            </List>
          )}
        </div>
      )}
    </Stack>
  )
}

function Preview({ result, picture, check }) {
  if (!result) return null
  return (
    <Stack gap="lg">
      <Card
        id="card"
        name="On Facebook, LinkedIn, Slack and most other sites"
        card={result.card}
        picture={picture}
        wide
      />
      <Card id="x" name="On X" card={result.x} picture={picture} wide={result.x.large} />
      {(result.card.image || result.x.image) && <PictureCheck {...check} />}
      <Stack gap="xs">
        <Title order={3} size="h5">
          {result.problems.length === 0 ? 'Nothing is missing' : 'What to fix'}
        </Title>
        {result.problems.length === 0 ? (
          <Text size="sm" data-output="problems">
            The tags for the title, description, picture, address and X card are all there.
          </Text>
        ) : (
          <List size="sm" spacing={4} data-output="problems">
            {result.problems.map((problem) => (
              <List.Item key={problem}>{problem}</List.Item>
            ))}
          </List>
        )}
      </Stack>
      <Stack gap="xs">
        <Title order={3} size="h5" id="og-tags">
          Tags found
        </Title>
        <Box tabIndex={0} role="region" aria-labelledby="og-tags" style={{ overflowX: 'auto' }}>
          <Table striped verticalSpacing={4} data-output="tags">
            <Table.Thead>
              <Table.Tr>
                <Table.Th scope="col">Tag</Table.Th>
                <Table.Th scope="col">Content</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {result.tags.map(([name, content], i) => (
                <Table.Tr key={i}>
                  <Table.Td ff="monospace" style={{ whiteSpace: 'nowrap' }}>
                    {name}
                  </Table.Td>
                  <Table.Td style={{ overflowWrap: 'anywhere' }}>{content || '(empty)'}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Box>
      </Stack>
    </Stack>
  )
}

export default function OpenGraphPreview() {
  const [file, setFile] = useState(null)
  const [size, setSize] = useState(null)
  const [error, setError] = useState(null)
  // The address the browser gave the chosen file, to hand back when it is no longer shown.
  const lent = useRef(null)
  const release = () => {
    if (lent.current) URL.revokeObjectURL(lent.current)
    lent.current = null
  }
  useEffect(() => release, [])

  function choose(chosen) {
    release()
    setSize(null)
    if (!chosen.type.startsWith('image/')) {
      setFile(null)
      setError(new ToolError(`${chosen.name} is not a picture.`))
      return
    }
    lent.current = URL.createObjectURL(chosen)
    setFile({ url: lent.current, name: chosen.name, bytes: chosen.size, type: chosen.type })
    setError(null)
  }
  function broken() {
    release()
    setError(new ToolError(`${file.name} is not a picture this browser can show.`))
    setFile(null)
  }

  return (
    <FormTool tool={tool}>
      {(result) => (
        <div aria-live="polite">
          <Preview
            result={result}
            picture={{ file, onSize: setSize, onBroken: broken }}
            check={{ file, size, error, onFile: choose }}
          />
        </div>
      )}
    </FormTool>
  )
}
