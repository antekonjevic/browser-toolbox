/**
 * An error caused by the user's input, with a message meant for them. Tool
 * functions throw it for bad input; the shared UIs show its message. Any other
 * error is a bug.
 */
export class ToolError extends Error {
  name = 'ToolError'
}
