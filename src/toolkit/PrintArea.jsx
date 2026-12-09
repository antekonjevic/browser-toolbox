import { Button, Group, Stack } from '@mantine/core'
import { useMounted } from '@mantine/hooks'
import { IconPrinter } from '@tabler/icons-react'
import { createPortal } from 'react-dom'
import classes from './PrintArea.module.css'

/**
 * A document made for paper: shown as a preview, and printed alone, without
 * the rest of the site around it. `page` is the paper size and margin as CSS
 * (@page) values. The browser's print dialog also saves it as a PDF.
 *
 * `preview` is what the screen shows when that is not the document itself (a
 * small picture of a full page); `actions` are more buttons beside "Print".
 */
export function PrintArea({
  children,
  preview = children,
  actions,
  page = 'A4',
  margin = '15mm',
  label = 'Document',
}) {
  const mounted = useMounted()
  return (
    <Stack gap="xs">
      <div
        className={`${classes.sheet} ${classes.preview}`}
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        {preview}
      </div>
      <Group gap="xs">
        <Button leftSection={<IconPrinter size={16} />} onClick={() => window.print()}>
          Print or save as PDF
        </Button>
        {actions}
      </Group>
      {mounted &&
        createPortal(
          <div data-print-root className={`${classes.sheet} ${classes.print}`}>
            <style>{`@page { size: ${page}; margin: ${margin}; }`}</style>
            {children}
          </div>,
          document.body,
        )}
    </Stack>
  )
}
