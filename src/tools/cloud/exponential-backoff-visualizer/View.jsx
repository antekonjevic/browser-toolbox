import { Text } from '@mantine/core'
import { waitText } from '#lib/cloud/amounts.js'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import classes from './Backoff.module.css'
import * as tool from './tool.js'

const time = (milliseconds) => waitText(milliseconds / 1000)

/** The waits as a table, with a bar for each that is drawn to the scale of the longest. */
function Waits({ result }) {
  if (!result) return null
  const { rows } = result
  const longest = Math.max(...rows.map((row) => row.most))
  const share = (value) => `${(value / longest) * 100}%`
  const random = rows.some((row) => row.least !== row.most)
  return (
    <div>
      <table className={classes.table} data-output="waits">
        <caption>The wait before each retry</caption>
        <thead>
          <tr>
            <th scope="col">Retry</th>
            <th scope="col">Wait</th>
            <th scope="col" className={classes.bars}>
              To scale
            </th>
            <th scope="col">In all</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.retry} data-retry={row.retry}>
              <th scope="row">{row.retry}</th>
              <td>
                {time(row.wait)}
                {random && (
                  <span className={classes.range}>
                    {time(row.least)} to {time(row.most)}
                  </span>
                )}
              </td>
              <td className={classes.bars}>
                {/* The bars repeat the numbers beside them. */}
                <div className={classes.track} aria-hidden="true">
                  {random && (
                    <span
                      className={classes.span}
                      style={{ left: share(row.least), width: share(row.most - row.least) }}
                    />
                  )}
                  <span className={classes.wait} style={{ width: share(row.wait) }} />
                </div>
              </td>
              <td>{time(row.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {random && (
        <Text size="xs" c="dimmed" mt={6}>
          Dark bar: the wait drawn this time. Light bar: what that wait can be. “Draw again” draws
          all the waits anew.
        </Text>
      )}
    </div>
  )
}

export default function ExponentialBackoffVisualizer() {
  return <StatsTool tool={tool}>{(result) => <Waits result={result} />}</StatsTool>
}
