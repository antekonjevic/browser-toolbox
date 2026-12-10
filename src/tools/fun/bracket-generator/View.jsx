import { FormTool } from '#toolkit/FormTool.jsx'
import { CopyResult } from '#toolkit/parts.jsx'
import { PrintArea } from '#toolkit/PrintArea.jsx'
import classes from './Bracket.module.css'
import * as tool from './tool.js'

function Round({ name, matches }) {
  return (
    <div className={classes.round}>
      <div className={classes.name}>{name}</div>
      <ol className={classes.matches} aria-label={name}>
        {matches.map((places, at) => (
          <li key={at} className={classes.match} data-match>
            {places.map((place, side) => (
              <span key={side} className={place === null ? classes.bye : undefined}>
                {place ?? 'bye'}
              </span>
            ))}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Bracket({ result }) {
  const { title, rounds } = result
  return (
    <PrintArea
      page="A4 landscape"
      label="Bracket"
      actions={<CopyResult value={result.text} name="bracket" />}
    >
      {title && <h2 className={classes.title}>{title}</h2>}
      <div className={classes.bracket} style={{ '--rows': rounds[0].matches.length }}>
        {rounds.map((round) => (
          <Round key={round.name} name={round.name} matches={round.matches} />
        ))}
        <Round name="Champion" matches={[['']]} />
      </div>
    </PrintArea>
  )
}

export default function BracketGenerator() {
  return <FormTool tool={tool}>{(result) => result && <Bracket result={result} />}</FormTool>
}
