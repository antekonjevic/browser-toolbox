import { Button, Group, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useEffect } from 'react'
import { registerServiceWorker } from '../lib/updates.js'

function showUpdateNotice(apply) {
  notifications.show({
    id: 'update',
    title: 'New version available',
    autoClose: false,
    message: (
      <Group justify="space-between" wrap="nowrap" gap="sm">
        <Text size="sm">Reload to get the latest tools and fixes.</Text>
        <Button size="xs" onClick={apply}>
          Reload
        </Button>
      </Group>
    ),
  })
}

/**
 * Registers the service worker (production builds only) and shows a
 * notification when a new version is ready.
 */
export function UpdateNotice() {
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    registerServiceWorker(navigator.serviceWorker, '/sw.js', showUpdateNotice, () =>
      window.location.reload(),
    ).catch(() => {
      // Without a service worker the site still works; it just isn't offline-ready.
    })
  }, [])
  return null
}
