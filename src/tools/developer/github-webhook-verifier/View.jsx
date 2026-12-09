import { StatsTool } from '#toolkit/StatsTool.jsx'
import * as tool from './tool.js'

export default function GithubWebhookVerifier() {
  return <StatsTool tool={tool} />
}
