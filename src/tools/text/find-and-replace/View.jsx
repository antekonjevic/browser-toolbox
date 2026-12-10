import { StatsTool } from '#toolkit/StatsTool.jsx'
import { inWorker } from '#toolkit/worker-task.js'
import * as tool from './tool.js'

// A visitor's regular expression can take longer than anyone can wait: a
// repeat inside a repeat tries every way to split the text. It runs in a
// worker, which is stopped when it runs too long. A plain search has no such
// case and runs on the page.
const inBackground = inWorker(
  () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }),
  {
    limit: 2000,
    slow: 'This pattern was stopped after 2 seconds without an answer. A repeat inside a repeat, such as (a+)+, can take forever on a text that almost matches.',
  },
)
const careful = {
  ...tool,
  build: (values) =>
    values.regex && values.find !== '' ? inBackground(values) : tool.build(values),
}

export default function FindAndReplace() {
  return <StatsTool tool={careful} />
}
