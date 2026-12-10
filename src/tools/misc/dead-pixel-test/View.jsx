import { Button, Group, List, Text, VisuallyHidden } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ToolFrame } from '#toolkit/parts.jsx'
import classes from './Screen.module.css'
import { COLORS, announce, step } from './tool.js'

// Older Safari has the full screen under names of its own.
const fullScreenElement = () => document.fullscreenElement ?? document.webkitFullscreenElement
const leaveFullScreen = () =>
  (document.exitFullscreen ?? document.webkitExitFullscreen).call(document)

export default function DeadPixelTest() {
  // The color on show, or -1 while no test runs.
  const [index, setIndex] = useState(-1)
  const [hinted, setHinted] = useState(false)
  const screen = useRef(null)
  const start = useRef(null)
  // True while the screen is full because of this test.
  const full = useRef(false)
  const running = index >= 0

  function end() {
    setIndex(-1)
    if (fullScreenElement()) leaveFullScreen()
    // A browser keeps the focus inside a full screen: there, it moves once the screen is left.
    start.current.focus()
  }

  function go(key) {
    const next = step(index, key)
    if (next === null) return false
    if (next < 0) end()
    else {
      setIndex(next)
      setHinted(true)
    }
    return true
  }

  // The test ends when the full screen is left: Escape does that without telling
  // the page of a key. Only now can the focus go back to the button.
  useEffect(() => {
    const onChange = () => {
      if (fullScreenElement()) {
        full.current = true
        return
      }
      if (!full.current) return
      full.current = false
      setIndex(-1)
      start.current.focus()
    }
    document.addEventListener('fullscreenchange', onChange)
    document.addEventListener('webkitfullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      document.removeEventListener('webkitfullscreenchange', onChange)
    }
  }, [])

  function begin() {
    // The colored box has to be in the page before it can fill the screen.
    flushSync(() => {
      setIndex(0)
      setHinted(false)
    })
    const box = screen.current
    box.focus()
    const request = box.requestFullscreen ?? box.webkitRequestFullscreen
    // Where a browser has no full screen, or refuses, the box still covers the window.
    Promise.resolve(request?.call(box)).catch(() => {})
  }

  return (
    <ToolFrame>
      <Text>
        The test fills the whole screen with one plain color after another. Look over the screen for
        a dot that does not belong, then click or press Space for the next color. Escape ends the
        test.
      </Text>
      <List spacing={4} size="sm" data-output="colors">
        {COLORS.map((color) => (
          <List.Item key={color.name}>
            <span className={classes.swatch} style={{ background: color.value }} />
            <b>{color.name}.</b> {color.shows}.
          </List.Item>
        ))}
      </List>
      <Group>
        <Button ref={start} onClick={begin}>
          Start the test
        </Button>
      </Group>
      {running && (
        // The box is the whole test: a click anywhere in it shows the next color.
        <div
          ref={screen}
          className={classes.screen}
          style={{ background: COLORS[index].value }}
          role="dialog"
          aria-modal="true"
          aria-label="Dead pixel test"
          tabIndex={-1}
          data-screen={COLORS[index].name}
          onClick={() => go('click')}
          onKeyDown={(event) => {
            if (go(event.key)) event.preventDefault()
          }}
        >
          <VisuallyHidden aria-live="assertive">{announce(index)}</VisuallyHidden>
          {!hinted && (
            <p className={classes.hint} aria-hidden="true">
              Click or press Space for the next color. The arrow keys go back and forth, and Escape
              ends the test.
            </p>
          )}
        </div>
      )}
    </ToolFrame>
  )
}
