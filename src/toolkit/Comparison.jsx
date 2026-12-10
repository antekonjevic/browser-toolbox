import { Group, Paper, Stack, Text } from '@mantine/core'
import classes from './Comparison.module.css'
import { CopyResult } from './parts.jsx'

// Very long comparisons stay quick to draw; the copied text has every line.
const SHOWN = 2000

const SIGNS = { same: '', removed: '\u{2212}', added: '+' }
const NAMES = { removed: 'Removed', added: 'Added' }
const ELEMENTS = { same: 'span', removed: 'del', added: 'ins' }

function Row({ row }) {
  if (row.type === 'gap') {
    return (
      <div className={classes.gap}>
        {row.count === 1 ? '1 unchanged line' : `${row.count} unchanged lines`}
      </div>
    )
  }
  const Line = ELEMENTS[row.type]
  return (
    <div className={`${classes.row} ${classes[row.type] ?? ''}`} data-type={row.type}>
      <span className={classes.number} aria-hidden="true">
        {row.left}
      </span>
      <span className={classes.number} aria-hidden="true">
        {row.right}
      </span>
      <span className={classes.sign} aria-label={NAMES[row.type]} role={NAMES[row.type] && 'img'}>
        {SIGNS[row.type]}
      </span>
      <Line className={classes.text}>
        {row.parts
          ? row.parts.map((part, i) =>
              part.changed ? (
                <span key={i} className={classes.changed}>
                  {part.text}
                </span>
              ) : (
                part.text
              ),
            )
          : row.text}
      </Line>
    </div>
  )
}

/**
 * Two texts compared line by line, for the tools that show what changed.
 * `result` is { summary, approximate, rows, text }: a sentence that sums it
 * up, whether the texts were too unlike to line up, the rows of
 * `diffLines` (with { type: 'gap', count } for unchanged lines that are
 * folded away), and the comparison as text to copy, empty when nothing
 * differs. It is undefined until there is a result.
 */
export function Comparison({ result }) {
  return (
    <Stack gap="xs">
      <Text fw={600} data-output="summary" aria-live="polite">
        {result?.summary}
      </Text>
      {result?.approximate && (
        <Text size="sm">
          These texts have too little in common to line up: the first is shown as removed and the
          second as added.
        </Text>
      )}
      {result && result.text !== '' && (
        <>
          <Paper
            withBorder
            className={classes.diff}
            role="region"
            aria-label="Comparison"
            // The comparison scrolls, so it must be reachable by keyboard.
            tabIndex={0}
            data-output="rows"
          >
            {result.rows.slice(0, SHOWN).map((row, i) => (
              <Row key={i} row={row} />
            ))}
            {result.rows.length > SHOWN && (
              <div className={classes.gap}>
                …and {result.rows.length - SHOWN} more lines. Copy the comparison to see them all.
              </div>
            )}
          </Paper>
          <Group gap="xs">
            <CopyResult value={result.text} name="the comparison as text" />
          </Group>
        </>
      )}
    </Stack>
  )
}
