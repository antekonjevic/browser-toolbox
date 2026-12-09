import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

export default function SlackWebhookVerifier() {
  return <StatsTool tool={tool} />
}
