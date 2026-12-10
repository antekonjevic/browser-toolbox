import { Button, CopyButton, Group, Paper, Stack, Text, Textarea, Title } from '@mantine/core'
import { useMounted } from '@mantine/hooks'
import { useState } from 'react'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import { errorMessage } from './useToolResult.js'

/**
 * The frame around every tool's interface. `data-ready` appears once the page
 * is interactive, so browser tests know when typing will take effect.
 */
export function ToolFrame({ children }) {
  const ready = useMounted()
  return (
    <Paper withBorder p={{ base: 'sm', sm: 'lg' }} data-tool-area data-ready={ready || undefined}>
      <Stack gap="md">{children}</Stack>
    </Paper>
  )
}

/** A copy-to-clipboard button. `name` tells screen readers what it copies. */
export function CopyResult({ value, name }) {
  return (
    <CopyButton value={value}>
      {({ copied, copy }) => (
        <Button
          variant="default"
          leftSection={copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
          onClick={copy}
          disabled={!value}
          aria-label={name && (copied ? `Copied ${name}` : `Copy ${name}`)}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      )}
    </CopyButton>
  )
}

/**
 * Copies formatted text (italics, links, a table) the way a word processor or
 * mail program takes it, with a plain version for everything else.
 */
export function CopyFormatted({ html, text, label = 'Copy with formatting' }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const part = (value, type) => new Blob([value], { type })
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': part(html, 'text/html'),
        'text/plain': part(text, 'text/plain'),
      }),
    ])
    setCopied(true)
    setTimeout(() => setCopied(false), 1000)
  }
  return (
    <Button
      variant="default"
      leftSection={copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
      onClick={copy}
      disabled={!html}
    >
      {copied ? 'Copied' : label}
    </Button>
  )
}

/** A read-only result with its copy button. */
export function OutputBox({ label, value, actions, minRows = 4, copyName }) {
  return (
    <Stack gap="xs">
      <Textarea
        label={label}
        value={value}
        readOnly
        autosize
        minRows={minRows}
        maxRows={16}
        spellCheck={false}
        styles={{ input: { fontFamily: 'var(--mantine-font-family-monospace)' } }}
      />
      <Group gap="xs">
        <CopyResult value={value} name={copyName} />
        {actions}
      </Group>
    </Stack>
  )
}

/**
 * Announces errors to screen readers. The region is always in the page, so
 * that a new message is read out when it appears.
 */
export function ToolMessage({ error }) {
  return (
    <div aria-live="polite">
      {error && (
        <Text c="var(--mantine-color-error)" size="sm" data-tool-error>
          {errorMessage(error)}
        </Text>
      )}
    </div>
  )
}

/** The worked example under a tool, with a button that loads it. */
export function ExampleBlock({ children, settings, onTry }) {
  return (
    <Stack gap="xs" component="section" aria-labelledby="tool-example">
      <Title order={2} size="h4" id="tool-example">
        Example
      </Title>
      {settings && (
        // A setting can be one long word (a key, an encrypted text): it breaks where it must.
        <Text size="sm" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
          {settings}
        </Text>
      )}
      {children}
      <Group>
        <Button variant="default" onClick={onTry}>
          Try this example
        </Button>
      </Group>
    </Stack>
  )
}

/** Shows a text sample in a scrollable monospace block. */
export function Sample({ label, children }) {
  return (
    <div>
      <Text size="sm" fw={500}>
        {label}
      </Text>
      <Text
        component="pre"
        size="sm"
        ff="monospace"
        m={0}
        p="xs"
        // Long samples scroll, so the block must be reachable by keyboard.
        tabIndex={0}
        bg="var(--mantine-color-default-hover)"
        style={{
          borderRadius: 'var(--mantine-radius-sm)',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          maxHeight: '12rem',
          overflow: 'auto',
        }}
      >
        {children === '' ? '(empty)' : children}
      </Text>
    </div>
  )
}
