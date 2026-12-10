import { Box, Button, Group, NativeSelect, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { Field } from '#toolkit/Fields.jsx'
import { ExampleBlock, OutputBox, Sample, ToolFrame } from '#toolkit/parts.jsx'
import {
  ALIGN_OPTIONS,
  EXAMPLE,
  MOST_COLUMNS,
  MOST_ROWS,
  PRETTY_FIELD,
  addColumn,
  addRow,
  emptyGrid,
  isCells,
  pasteCells,
  removeColumn,
  removeRow,
  setAlign,
  setCell,
  tableOf,
} from './tool.js'

const cellName = (row, column) =>
  row === 0 ? `Header of column ${column + 1}` : `Row ${row}, column ${column + 1}`

export default function MarkdownTableGenerator() {
  const [grid, setGrid] = useState(emptyGrid)
  const [pretty, setPretty] = useState(PRETTY_FIELD.default)
  const rows = grid.cells.length
  const columns = grid.align.length

  const paste = (row, column) => (event) => {
    const text = event.clipboardData.getData('text')
    if (!isCells(text)) return
    event.preventDefault()
    setGrid(pasteCells(grid, row, column, text))
  }

  return (
    <ToolFrame>
      <Text size="sm" c="dimmed">
        Type into the cells, or paste cells copied from a spreadsheet into any of them. The first
        row is the header.
      </Text>
      {/* A wide grid scrolls inside its own box, not the page. */}
      <Box style={{ overflowX: 'auto' }} role="group" aria-label="The cells">
        <table data-output="grid" style={{ borderSpacing: 4 }}>
          <thead>
            <tr>
              {grid.align.map((align, column) => (
                <th key={column} style={{ fontWeight: 'normal', minWidth: 130 }}>
                  <NativeSelect
                    size="xs"
                    aria-label={`Alignment of column ${column + 1}`}
                    data={ALIGN_OPTIONS}
                    value={align}
                    onChange={(event) => setGrid(setAlign(grid, column, event.currentTarget.value))}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.cells.map((cells, row) => (
              <tr key={row}>
                {cells.map((cell, column) => (
                  <td key={column}>
                    <TextInput
                      aria-label={cellName(row, column)}
                      value={cell}
                      onChange={(event) =>
                        setGrid(setCell(grid, row, column, event.currentTarget.value))
                      }
                      onPaste={paste(row, column)}
                      autoComplete="off"
                      styles={row === 0 ? { input: { fontWeight: 700 } } : undefined}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
      <Group gap="xs">
        <Button
          variant="default"
          onClick={() => setGrid(addRow(grid))}
          disabled={rows >= MOST_ROWS}
        >
          Add a row
        </Button>
        <Button
          variant="default"
          onClick={() => setGrid(addColumn(grid))}
          disabled={columns >= MOST_COLUMNS}
        >
          Add a column
        </Button>
        <Button variant="default" onClick={() => setGrid(removeRow(grid))} disabled={rows <= 1}>
          Remove the last row
        </Button>
        <Button
          variant="default"
          onClick={() => setGrid(removeColumn(grid))}
          disabled={columns <= 1}
        >
          Remove the last column
        </Button>
        <Button variant="default" onClick={() => setGrid(emptyGrid(rows, columns))}>
          Empty the cells
        </Button>
      </Group>
      <Field field={PRETTY_FIELD} value={pretty} onChange={setPretty} />
      <OutputBox
        label="Markdown table"
        value={tableOf(grid, { pretty })}
        copyName="the Markdown table"
      />
      <ExampleBlock
        settings="Three columns, the last one centered"
        onTry={() => {
          setGrid(EXAMPLE)
          setPretty(true)
        }}
      >
        <Sample label="Markdown table">{tableOf(EXAMPLE)}</Sample>
      </ExampleBlock>
    </ToolFrame>
  )
}
