// Running a visitor's regular expression.
import { ToolError } from '#toolkit/tool-error.js'

/**
 * What `run` returns. A browser reads a pattern fully only when it is first
 * used, so one that is too long or too deeply nested fails there, and not
 * where it was made: that failure is the visitor's pattern, not a bug.
 */
export function runPattern(run) {
  try {
    return run()
  } catch (error) {
    if (error.name !== 'SyntaxError') throw error
    throw new ToolError('This regular expression is too long or too deeply nested to run.')
  }
}
