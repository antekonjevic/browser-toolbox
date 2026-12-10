import { Button, Group, Text } from '@mantine/core'
import { useEffect, useState } from 'react'
import { OutputBox, ToolFrame } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import classes from './Keyboard.module.css'
import { BLOCKS, START, describe, keyDown, keyUp, letGo, outputs } from './tool.js'

export default function KeyboardTest() {
  const [test, setTest] = useState(START)
  const [focused, setFocused] = useState(false)

  // A key that comes up while another window is in front is never heard of.
  useEffect(() => {
    const release = () => setTest(letGo)
    window.addEventListener('blur', release)
    return () => window.removeEventListener('blur', release)
  }, [])

  function onKeyDown(event) {
    // Tab moves on, so that nobody gets stuck here; shortcuts of the browser stay its own.
    const leaves = event.key === 'Tab' || event.ctrlKey || event.metaKey
    if (!leaves) event.preventDefault()
    setTest((before) => keyDown(before, event))
  }

  const stateOf = (code) =>
    test.held.includes(code) ? 'held' : test.seen.includes(code) ? 'seen' : 'new'
  const result = describe(test)

  return (
    <ToolFrame>
      <Text size="sm" c="dimmed" aria-live="polite">
        {focused
          ? 'Press every key. One that stays plain was not heard. Tab moves on to the rest of the page.'
          : 'Click the keyboard, then press every key.'}
      </Text>
      <div
        className={classes.frame}
        tabIndex={0}
        role="application"
        aria-label="Keyboard test area: press keys to mark them. Tab moves on."
        data-capture
        onKeyDown={onKeyDown}
        onKeyUp={(event) => setTest((before) => keyUp(before, event))}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          setTest(letGo)
        }}
      >
        {/* The drawing is for the eye; what it shows is said in words below. */}
        <div className={classes.board} aria-hidden="true">
          {BLOCKS.map((block) => (
            <div key={block.name} className={classes.block}>
              {block.rows.map((row, i) => (
                <div key={i} className={classes.row}>
                  {row.map((item, j) =>
                    item.code ? (
                      <span
                        key={item.code}
                        className={classes.key}
                        style={{ '--width': item.width }}
                        data-code={item.code}
                        data-state={stateOf(item.code)}
                      >
                        {item.label}
                      </span>
                    ) : (
                      <span key={j} className={classes.space} style={{ '--width': item.gap }} />
                    ),
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Stats outputs={outputs} values={result} />
      <OutputBox label="Keys still to press" value={result.text} minRows={3} />
      <Group>
        <Button variant="default" onClick={() => setTest(START)}>
          Start again
        </Button>
      </Group>
    </ToolFrame>
  )
}
