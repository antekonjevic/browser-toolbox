import { FormTool } from '#toolkit/FormTool.jsx'
import { CopyResult } from '#toolkit/parts.jsx'
import { PrintArea } from '#toolkit/PrintArea.jsx'
import classes from './Bingo.module.css'
import * as tool from './tool.js'

function Card({ rows, header, title, number }) {
  return (
    <table
      className={`${classes.card} ${header ? '' : classes.words}`}
      aria-label={`Card ${number}`}
      data-card
    >
      {title && <caption>{title}</caption>}
      {header && (
        <thead>
          <tr>
            {header.map((letter) => (
              <th key={letter} scope="col">
                {letter}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map((row, at) => (
          <tr key={at}>
            {row.map((square, column) => (
              <td key={column} className={square === tool.FREE ? classes.free : undefined}>
                {square}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Cards({ result }) {
  return (
    <PrintArea
      page="A4 portrait"
      label="Bingo cards"
      actions={<CopyResult value={result.text} name="cards" />}
    >
      <div className={classes.cards}>
        {result.cards.map((rows, at) => (
          <Card key={at} rows={rows} header={result.header} title={result.title} number={at + 1} />
        ))}
      </div>
    </PrintArea>
  )
}

export default function BingoCardGenerator() {
  return <FormTool tool={tool}>{(result) => result && <Cards result={result} />}</FormTool>
}
