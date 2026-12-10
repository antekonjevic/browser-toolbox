import { Progress, Switch, Text } from '@mantine/core'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { tools } from './all-tools.js'
import { OFFLINE_MB } from './config.js'
import { megabytes, offlineState, startOffline, stopOffline } from './offline.js'

// The browser's own service workers and stores, in a production build only:
// there is no worker to register while developing.
const browserParts = () =>
  import.meta.env.PROD && 'serviceWorker' in navigator
    ? { container: navigator.serviceWorker, stores: window.caches }
    : null

/**
 * The switch for offline use. Off, the site stores nothing ahead and loads a
 * tool when it is opened. On, every tool is downloaded once and kept in the
 * browser. Shown only once the page knows which it is, and not at all where
 * the browser has no service workers. `parts` replaces the browser's objects in tests.
 */
export function OfflineSwitch({ parts = browserParts }) {
  // null until known, then 'off', 'loading' or 'on'.
  const [state, setState] = useState(null)
  const [progress, setProgress] = useState(null)
  const [failed, setFailed] = useState(false)
  // Set when the visitor stops a download, which is then no failure.
  const stopped = useRef(false)
  const [{ container, stores }] = useState(() => parts() ?? {})
  const about = useId()

  const start = useCallback(async () => {
    stopped.current = false
    setFailed(false)
    setProgress(null)
    setState('loading')
    try {
      await startOffline(container, '/sw.js', (done, total) => setProgress({ done, total }))
      setState('on')
    } catch {
      if (stopped.current) return
      setState('off')
      setFailed(true)
    }
  }, [container])

  const stop = async () => {
    stopped.current = true
    setFailed(false)
    setState('off')
    await stopOffline(container, stores).catch(() => {})
  }

  useEffect(() => {
    if (!container) return
    offlineState(container).then(
      (found) => (found === 'loading' ? start() : setState(found)),
      () => {},
    )
  }, [container, start])

  if (state === null) return null

  const description = {
    off: `Keeps all ${tools.length} tools in this browser, about ${OFFLINE_MB} MB, so that they also work without a connection.`,
    loading: progress
      ? `Downloading: ${megabytes(progress.done)} of ${megabytes(progress.total)} MB.`
      : 'Starting the download.',
    on: `All ${tools.length} tools are stored in this browser and work without a connection. Switching off deletes them.`,
  }[state]

  return (
    <div>
      <Switch
        checked={state !== 'off'}
        onChange={(event) => (event.currentTarget.checked ? start() : stop())}
        label="Offline use"
        aria-describedby={about}
      />
      {/* Not the switch's own description, which would become part of its name. */}
      <Text id={about} size="sm" c="dimmed" mt={6}>
        {description}
      </Text>
      {state === 'loading' && (
        <Progress
          value={progress ? (progress.done / progress.total) * 100 : 0}
          aria-label="Download for offline use"
          size="sm"
          mt="xs"
          maw={320}
        />
      )}
      {failed && (
        <Text size="sm" mt="xs" role="alert">
          The download did not finish. What arrived is kept: switch on again to go on.
        </Text>
      )}
    </div>
  )
}
