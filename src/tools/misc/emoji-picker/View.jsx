import { Button, NativeSelect, SimpleGrid, Text, TextInput } from '@mantine/core'
import { useMemo, useRef, useState } from 'react'
import { EMOJI_COUNT } from '#lib/text/emoji-data.js'
import { SKIN_TONES, emojiFacts, emojiGroups, emojiText, findEmoji } from '#lib/text/emoji.js'
import { OutputBox, ToolFrame } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import classes from './Picker.module.css'
import { countText, moveInGrid, outputs } from './tool.js'

const GROUPS = [
  { value: '', label: 'All groups' },
  ...emojiGroups().map((group) => ({ value: group, label: group })),
]

export default function EmojiPicker() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [tone, setTone] = useState('0')
  const [picked, setPicked] = useState([])
  const [last, setLast] = useState()
  // The one button of the grid that Tab stops at; the arrow keys move on from it.
  const [active, setActive] = useState(0)
  const grid = useRef(null)
  const found = useMemo(() => findEmoji(query, group), [query, group])

  function search(change) {
    change()
    setActive(0)
  }

  function pick(emoji, index) {
    const facts = emojiFacts(emoji, Number(tone))
    setPicked((before) => [...before, facts.text])
    setLast(facts)
    setActive(index)
  }

  function onKeyDown(event) {
    const buttons = [...grid.current.querySelectorAll('button')]
    const index = buttons.indexOf(event.target)
    // The buttons of the first row share their distance from the top.
    const second = buttons.findIndex((button) => button.offsetTop !== buttons[0].offsetTop)
    const next = moveInGrid(event.key, index, buttons.length, second < 0 ? buttons.length : second)
    if (next === null) return
    event.preventDefault()
    setActive(next)
    buttons[next].focus()
  }

  return (
    <ToolFrame>
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <TextInput
          label="Search"
          description="A name, a code point or an emoji"
          placeholder="heart, flag, 1F600"
          value={query}
          onChange={(event) => search(() => setQuery(event.currentTarget.value))}
          autoComplete="off"
          spellCheck={false}
        />
        <NativeSelect
          label="Group"
          description="Where to look"
          data={GROUPS}
          value={group}
          onChange={(event) => search(() => setGroup(event.currentTarget.value))}
        />
        <NativeSelect
          label="Skin tone"
          description="For people and hands"
          data={SKIN_TONES}
          value={tone}
          onChange={(event) => setTone(event.currentTarget.value)}
        />
      </SimpleGrid>
      <Text size="sm" c="dimmed" aria-live="polite" data-output="count">
        {countText(found.length, EMOJI_COUNT)}
        {found.length > 0 && ': click one to pick it; the arrow keys move between them.'}
      </Text>
      {found.length > 0 && (
        // A handler on the group catches the keys of its buttons.
        <div
          ref={grid}
          role="group"
          aria-label="Emoji"
          className={classes.grid}
          onKeyDown={onKeyDown}
        >
          {found.map((emoji, i) => (
            <button
              key={emoji.name}
              type="button"
              className={classes.emoji}
              aria-label={emoji.name}
              title={emoji.name}
              tabIndex={i === Math.min(active, found.length - 1) ? 0 : -1}
              onClick={() => pick(emoji, i)}
            >
              {emojiText(emoji, Number(tone))}
            </button>
          ))}
        </div>
      )}
      <OutputBox
        label="Picked"
        value={picked.join('')}
        minRows={2}
        actions={
          <>
            <Button
              variant="default"
              disabled={picked.length === 0}
              onClick={() => setPicked((before) => before.slice(0, -1))}
            >
              Remove the last
            </Button>
            <Button variant="default" disabled={picked.length === 0} onClick={() => setPicked([])}>
              Empty
            </Button>
          </>
        }
      />
      <Stats outputs={outputs} values={last} />
    </ToolFrame>
  )
}
