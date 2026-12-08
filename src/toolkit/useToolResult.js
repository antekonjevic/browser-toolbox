import { useEffect, useEffectEvent, useState } from 'react'

/**
 * Runs a tool's function whenever `key` changes, and returns its latest result
 * as `{ value, error, key }`. It runs only in the browser, after the page has
 * rendered, so tool code never runs during the build. Results that arrive
 * after a newer run has started are dropped, and the previous result stays on
 * screen until the new one is ready.
 */
export function useToolResult(compute, key) {
  const [result, setResult] = useState({ value: undefined, error: null, key: null })
  const onCompute = useEffectEvent(compute)

  useEffect(() => {
    let current = true
    Promise.resolve()
      .then(() => onCompute())
      .then(
        (value) => current && setResult({ value, error: null, key }),
        (error) => {
          if (!current) return
          // A ToolError is the user's input; anything else is a bug worth seeing.
          if (error?.name !== 'ToolError') console.error(error)
          setResult({ value: undefined, error, key })
        },
      )
    return () => {
      current = false
    }
  }, [key])

  return result
}

/** The message to show for a failed run. */
export function errorMessage(error) {
  return error?.name === 'ToolError'
    ? error.message
    : 'Something went wrong in this tool. Please report it on GitHub.'
}
