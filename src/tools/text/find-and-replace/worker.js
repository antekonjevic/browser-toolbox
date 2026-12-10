// The background worker of find and replace: a pattern that never finishes
// keeps this worker busy, and not the page.
import { serveWorker } from '#toolkit/worker-task.js'
import { build } from './tool.js'

serveWorker(build, globalThis)
