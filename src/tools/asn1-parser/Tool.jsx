import { Group, Stack, Textarea, Title } from '@mantine/core'
import { useDeferredValue, useMemo, useState } from 'react'
import {
  CopyResult,
  ExampleBlock,
  Sample,
  ToolFrame,
  ToolMessage,
} from '../../components/tool/parts.jsx'
import { nodeDetail } from '../../lib/asn1.js'
import { ToolError } from '../../lib/tool-error.js'
import classes from './Tree.module.css'
import { blockTitle, blocksText, readBlocks, SAMPLE } from './tool.js'

function read(input) {
  if (input.trim() === '') return {}
  try {
    return { blocks: readBlocks(input) }
  } catch (error) {
    if (error instanceof ToolError) return { error }
    throw error
  }
}

function Line({ node }) {
  return (
    <>
      <span className={classes.name}>{node.name}</span> {nodeDetail(node)}{' '}
      <span className={classes.where}>
        at {node.offset}, {node.headerLength}+{node.length} bytes
      </span>
    </>
  )
}

function Node({ node }) {
  if (!node.children?.length) {
    return (
      <li className={classes.leaf}>
        <Line node={node} />
      </li>
    )
  }
  return (
    <li>
      <details open>
        <summary className={classes.summary}>
          <Line node={node} />
        </summary>
        <ul>
          {node.children.map((child) => (
            <Node key={child.offset} node={child} />
          ))}
        </ul>
      </details>
    </li>
  )
}

export default function Asn1Parser() {
  const [input, setInput] = useState('')
  // Large inputs make large trees: the tree can lag a keystroke behind.
  const deferred = useDeferredValue(input)
  const { blocks, error } = useMemo(() => read(deferred), [deferred])

  return (
    <ToolFrame>
      <Textarea
        label="ASN.1 data"
        description="PEM, hex or Base64"
        value={input}
        onChange={(event) => setInput(event.currentTarget.value)}
        autosize
        minRows={6}
        maxRows={14}
        spellCheck={false}
        styles={{ input: { fontFamily: 'var(--mantine-font-family-monospace)' } }}
      />
      <ToolMessage error={error} />
      {blocks && (
        <Stack gap="md" data-output="tree">
          {blocks.map((block, index) => (
            <section key={index} aria-label={blockTitle(block)}>
              <Title order={2} size="h5" mb="xs">
                {blockTitle(block)}
              </Title>
              <ul className={classes.tree}>
                {block.nodes.map((node) => (
                  <Node key={node.offset} node={node} />
                ))}
              </ul>
            </section>
          ))}
          <Group>
            <CopyResult value={blocksText(blocks)} name="tree as text" />
          </Group>
        </Stack>
      )}
      <ExampleBlock onTry={() => setInput(SAMPLE)}>
        <Sample label="A certificate">{SAMPLE}</Sample>
      </ExampleBlock>
    </ToolFrame>
  )
}
