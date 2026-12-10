import { Switch } from '@mantine/core'
import { useState } from 'react'
import { FormTool } from '#toolkit/FormTool.jsx'
import { CopyResult } from '#toolkit/parts.jsx'
import { PrintArea } from '#toolkit/PrintArea.jsx'
import * as tool from './tool.js'
import classes from './WordSearch.module.css'

function Puzzle({ result }) {
  const [shown, setShown] = useState(false)
  return (
    <>
      <Switch
        label="Show the answers"
        checked={shown}
        onChange={(event) => setShown(event.currentTarget.checked)}
      />
      <PrintArea
        page="A4 portrait"
        label="Word search"
        actions={<CopyResult value={result.text} name="puzzle" />}
      >
        {result.title && <h2 className={classes.title}>{result.title}</h2>}
        <table className={classes.grid} style={{ '--size': result.size }} aria-label="Letters">
          <tbody>
            {result.rows.map((row, at) => (
              <tr key={at}>
                {row.map((letter, column) => {
                  const answer = shown && result.answers[at][column]
                  return (
                    <td
                      key={column}
                      className={answer ? classes.answer : undefined}
                      data-answer={answer || undefined}
                    >
                      {letter}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className={classes.words} aria-label="Words to find">
          {result.words.map((word) => (
            <li key={word}>{word}</li>
          ))}
        </ul>
      </PrintArea>
    </>
  )
}

export default function WordSearchGenerator() {
  return <FormTool tool={tool}>{(result) => result && <Puzzle result={result} />}</FormTool>
}
