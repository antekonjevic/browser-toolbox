import { Badge, Group, SegmentedControl, SimpleGrid, Stack, Text } from '@mantine/core'
import { useDeferredValue, useId, useMemo, useState } from 'react'
import { TwoInputs } from '../../components/tool/TwoInputs.jsx'
import {
  CopyResult,
  ExampleBlock,
  OutputBox,
  Sample,
  ToolFrame,
  ToolMessage,
} from '../../components/tool/parts.jsx'
import { ToolError } from '../../lib/tool-error.js'
import { SAMPLE, compare, jsonPatch, pathText, report, short, summary } from './tool.js'

const LABELS = { add: 'Added', remove: 'Removed', replace: 'Changed' }
const COLORS = { add: 'green', remove: 'red', replace: 'yellow' }
// Long lists stay quick to draw; the copied text has every change.
const SHOWN = 500

function run([left, right]) {
  if (left.trim() === '' || right.trim() === '') return {}
  try {
    return { changes: compare(left, right) }
  } catch (error) {
    if (error instanceof ToolError) return { error }
    throw error
  }
}

function ChangeList({ changes }) {
  return (
    <Stack component="ul" gap={6} m={0} p={0} style={{ listStyle: 'none' }} data-output="changes">
      {changes.slice(0, SHOWN).map((change) => (
        <Group
          component="li"
          key={`${change.op}${pathText(change.path)}`}
          gap="sm"
          wrap="nowrap"
          align="baseline"
        >
          {/* The dot variant keeps the label in the text color, so it reads in both themes. */}
          <Badge color={COLORS[change.op]} variant="dot" miw={96} style={{ flexShrink: 0 }}>
            {LABELS[change.op]}
          </Badge>
          <Text size="sm" ff="monospace" style={{ overflowWrap: 'anywhere' }}>
            {pathText(change.path)}
            {': '}
            {change.op === 'add' ? short(change.after) : short(change.before)}
            {change.op === 'replace' && ` → ${short(change.after)}`}
          </Text>
        </Group>
      ))}
      {changes.length > SHOWN && (
        <Text component="li" size="sm" c="dimmed">
          …and {changes.length - SHOWN} more. Copy the list to see them all.
        </Text>
      )}
    </Stack>
  )
}

export default function JsonDiff() {
  const [values, setValues] = useState(['', ''])
  const [view, setView] = useState('changes')
  const deferred = useDeferredValue(values)
  const { changes, error } = useMemo(() => run(deferred), [deferred])
  const viewLabel = useId()

  return (
    <ToolFrame>
      <TwoInputs labels={['Original JSON', 'Changed JSON']} values={values} onChange={setValues} />
      <ToolMessage error={error} />
      {changes && (
        <Stack gap="sm">
          <Text fw={600} data-output="summary">
            {summary(changes)}
          </Text>
          {changes.length > 0 && (
            <>
              <div>
                <Text id={viewLabel} component="div" size="sm" fw={500} mb={4}>
                  Show
                </Text>
                <SegmentedControl
                  aria-labelledby={viewLabel}
                  value={view}
                  onChange={setView}
                  data={[
                    { value: 'changes', label: 'Changes' },
                    { value: 'patch', label: 'JSON Patch' },
                  ]}
                />
              </div>
              {view === 'changes' ? (
                <>
                  <ChangeList changes={changes} />
                  <Group>
                    <CopyResult value={report(changes)} name="the list of changes" />
                  </Group>
                </>
              ) : (
                <OutputBox label="JSON Patch (RFC 6902)" value={jsonPatch(changes)} />
              )}
            </>
          )}
        </Stack>
      )}
      <ExampleBlock onTry={() => setValues(SAMPLE)}>
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <Sample label="Original JSON">{SAMPLE[0]}</Sample>
          <Sample label="Changed JSON">{SAMPLE[1]}</Sample>
        </SimpleGrid>
      </ExampleBlock>
    </ToolFrame>
  )
}
