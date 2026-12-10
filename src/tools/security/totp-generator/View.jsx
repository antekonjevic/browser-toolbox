import { Group, Progress } from '@mantine/core'
import { useState } from 'react'
import { initialFieldState } from '#toolkit/fields.js'
import { FormFields } from '#toolkit/FormFields.jsx'
import { formStatus } from '#toolkit/FormTool.jsx'
import { CopyResult, ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import { useNow } from '#toolkit/useTick.js'
import { useToolResult } from '#toolkit/useToolResult.js'
import { build, fields, outputs } from './tool.js'

export default function TotpGenerator() {
  const [state, setState] = useState(() => initialFieldState(fields))
  const { values, shown, errors, ready } = formStatus(fields, state)
  // Four looks a second, so that no second is skipped when a tick comes late.
  const now = useNow(true, 250)
  const second = now === null ? null : Math.floor(now / 1000)
  const waiting = !ready || second === null

  // Worked out again every second: the time that is left changes, and at the
  // end of a period the codes do.
  const result = useToolResult(
    () => (waiting ? undefined : build(values, undefined, new Date(second * 1000))),
    JSON.stringify([state, second]),
  )
  const codes = waiting ? undefined : result.value

  return (
    <ToolFrame>
      <FormFields fields={shown} state={state} errors={errors} onChange={setState} />
      <Stats outputs={outputs} values={codes} />
      {/* The same as "Changes in", for the eye. */}
      <Progress value={(codes?.share ?? 0) * 100} aria-hidden data-output="share" />
      <Group>
        <CopyResult value={codes?.code ?? ''} name="the code" />
      </Group>
      <ToolMessage error={waiting ? null : result.error} />
    </ToolFrame>
  )
}
