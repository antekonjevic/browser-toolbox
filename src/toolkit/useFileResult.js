import { useRef, useState } from 'react'

/**
 * What a tool made of the file it was given, as `{ value, error, load }`.
 * `load(file)` runs `read(file)`, which may be async; when several files are
 * read at once, only the most recent one counts. A file that cannot be read
 * clears the previous result.
 */
export function useFileResult(read) {
  const [state, setState] = useState({ value: null, error: null })
  const latest = useRef(0)

  async function load(file) {
    const run = ++latest.current
    try {
      const value = await read(file)
      if (run === latest.current) setState({ value, error: null })
    } catch (error) {
      if (run !== latest.current) return
      // A ToolError is about the file; anything else is a bug worth seeing.
      if (error?.name !== 'ToolError') console.error(error)
      setState({ value: null, error })
    }
  }

  return { ...state, load }
}
