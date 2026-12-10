import { Text } from '@mantine/core'
import { useEffect, useState } from 'react'
import { readWindow } from '#lib/device/screen.js'
import { OutputBox, ToolFrame } from './parts.jsx'
import { Stats } from './StatsTool.jsx'

/**
 * The numbers of the window and its screen (see readWindow), read again
 * whenever they change: when the window is resized, zoomed, turned or moved
 * to another screen. Undefined until the page runs in a browser.
 */
export function useWindowReading() {
  const [reading, setReading] = useState()
  useEffect(() => {
    const update = () => setReading(readWindow(window))
    // A new pixel ratio shows as a media query for the old one that stops matching.
    let query
    const onRatio = () => {
      update()
      watchRatio()
    }
    function watchRatio() {
      query?.removeEventListener('change', onRatio)
      query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      query.addEventListener('change', onRatio)
    }
    update()
    watchRatio()
    window.addEventListener('resize', update)
    window.visualViewport?.addEventListener('resize', update)
    window.screen.orientation?.addEventListener('change', update)
    return () => {
      query.removeEventListener('change', onRatio)
      window.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('resize', update)
      window.screen.orientation?.removeEventListener('change', update)
    }
  }, [])
  return reading
}

/**
 * The interface of a tool that tells about the window or the screen. The tool
 * exports `outputs`, `describe(reading)` that gives a value for each output id
 * and a `text` to copy, `outputLabel` for that text, and a `hint`.
 */
export function WindowTool({ tool }) {
  const reading = useWindowReading()
  const values = reading && tool.describe(reading)
  return (
    <ToolFrame>
      <Text size="sm" c="dimmed">
        {tool.hint}
      </Text>
      <Stats outputs={tool.outputs} values={values} />
      <OutputBox label={tool.outputLabel} value={values?.text ?? ''} minRows={6} />
    </ToolFrame>
  )
}
