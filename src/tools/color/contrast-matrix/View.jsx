import { Table, Text } from '@mantine/core'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

const border = '1px solid var(--mantine-color-default-border)'

/** A color with its name, as the heading of a row or a column. */
function Heading({ color, name, scope }) {
  return (
    <Table.Th scope={scope} style={{ whiteSpace: 'nowrap' }}>
      <span
        aria-hidden="true"
        style={{
          display: 'inline-block',
          width: 14,
          height: 14,
          marginRight: 6,
          verticalAlign: 'middle',
          borderRadius: 3,
          border,
          background: color,
        }}
      />
      {name}
    </Table.Th>
  )
}

/** The pair as it looks, without text: a bar in the text color on the background. */
function Pair({ text, background }) {
  return (
    <div
      aria-hidden="true"
      style={{ padding: '6px 8px', borderRadius: 4, border, background, marginBottom: 4 }}
    >
      <div style={{ height: 6, borderRadius: 3, background: text }} />
    </div>
  )
}

function Matrix({ result }) {
  if (!result) return null
  return (
    <Table.ScrollContainer minWidth={120 * (result.list.length + 1)}>
      <Table withTableBorder withColumnBorders data-output="matrix">
        <caption style={{ captionSide: 'top', textAlign: 'left', paddingBottom: 8 }}>
          Each row is a text color and each column a background.
        </caption>
        <Table.Thead>
          <Table.Tr>
            <Table.Td />
            {result.list.map((item, index) => (
              <Heading key={index} {...item} scope="col" />
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {result.rows.map((cells, row) => (
            <Table.Tr key={row}>
              <Heading {...result.list[row]} scope="row" />
              {cells.map((cell, column) => (
                <Table.Td key={column} data-level={cell?.level}>
                  {cell && (
                    <>
                      <Pair text={result.list[row].color} background={result.list[column].color} />
                      <Text size="sm" fw={cell.level === 'Fail' ? 400 : 600}>
                        {cell.level}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {cell.ratio}
                      </Text>
                    </>
                  )}
                </Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}

export default function ContrastMatrix() {
  return <StatsTool tool={tool}>{(result) => <Matrix result={result} />}</StatsTool>
}
