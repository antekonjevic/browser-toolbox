import { OutputBox } from '#toolkit/parts.jsx'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import { inWorker } from '#toolkit/worker-task.js'
import * as tool from './tool.js'

// Some patterns take longer than anyone can wait: a repeat inside a repeat
// tries every way to split the text. The matching is done in a worker, which
// is stopped when it runs too long.
const build = inWorker(
  () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }),
  {
    limit: 2000,
    slow: 'This pattern was stopped after 2 seconds without an answer. A repeat inside a repeat, such as (a+)+, can take forever on a text that almost matches.',
  },
)
const inBackground = { ...tool, build: (values) => build(values) }

export default function RegexTester() {
  return (
    <StatsTool tool={inBackground}>
      {(result) => (
        <OutputBox label="The pattern, piece by piece" value={result?.explanation ?? ''} />
      )}
    </StatsTool>
  )
}
