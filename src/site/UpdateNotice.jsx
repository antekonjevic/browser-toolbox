import { Button, Group, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useEffect } from 'react'
import { watchInstalled } from './updates.js'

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
 * Where offline use is on (production builds only), looks for a new version
 * and shows a notification when one is ready.
 */
export function UpdateNotice() {
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    watchInstalled(
      navigator.serviceWorker,
      '/sw.js',
      showUpdateNotice,
      () => window.location.reload(),
      document,
    ).catch(() => {
      // The stored version goes on working; the next page load looks again.
    })
  }, [])
  return null
}
