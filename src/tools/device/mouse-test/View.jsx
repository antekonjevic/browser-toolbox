import { Button, Group, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { ToolFrame } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import classes from './Mouse.module.css'
import {
  BUTTONS,
  START,
  buttonDown,
  buttonUp,
  describe,
  letGo,
  outputs,
  pointer,
  wheel,
} from './tool.js'

export default function MouseTest() {
  const [test, setTest] = useState(START)
  const area = useRef(null)

  useEffect(() => {
    const box = area.current
    // A button can come up anywhere, or in another window, where it is never heard of.
    const onUp = (event) => setTest((before) => buttonUp(before, event))
    const release = () => setTest(letGo)
    // The wheel is listened to here, and not by React, to keep it from scrolling the page.
    const onWheel = (event) => {
      event.preventDefault()
      setTest((before) => wheel(before, event))
    }
    window.addEventListener('mouseup', onUp)
    window.addEventListener('blur', release)
    box.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('blur', release)
      box.removeEventListener('wheel', onWheel)
    }
  }, [])

  function onMouseDown(event) {
    // Keeps the middle button from scrolling, and the side buttons from leaving the page.
    event.preventDefault()
    setTest((before) => buttonDown(before, { button: event.button, time: event.timeStamp }))
  }
  const stay = (event) => event.preventDefault()
  const seen = (event) => setTest((before) => pointer(before, event.pointerType || 'mouse'))

  const stateOf = (button) =>
    test.held.includes(button) ? 'held' : test.clicks[button] > 0 ? 'seen' : 'new'

  return (
    <ToolFrame>
      {/* The box takes clicks to count them: it is a place to test in, not a control. */}
      <div
        ref={area}
        className={classes.area}
        role="group"
        aria-label="Mouse test area"
        data-capture
        onMouseDown={onMouseDown}
        onMouseUp={stay}
        onAuxClick={stay}
        onContextMenu={stay}
        onPointerDown={seen}
        onPointerMove={seen}
      >
        <Text c="dimmed" size="sm">
          Click every button, double-click, and turn the wheel inside this box. The page does not
          scroll while the pointer is in here.
        </Text>
        <div className={classes.buttons}>
          {BUTTONS.map((button, i) => (
            <span
              key={button.id}
              className={classes.button}
              data-button={button.id}
              data-state={stateOf(i)}
            >
              {button.name}
            </span>
          ))}
        </div>
      </div>
      <Stats outputs={outputs} values={describe(test)} />
      <Group>
        <Button variant="default" onClick={() => setTest(START)}>
          Start again
        </Button>
      </Group>
    </ToolFrame>
  )
}
