import { Button, Group, Text, TextInput } from '@mantine/core'
import { useState } from 'react'
import { CopyResult, ExampleBlock, ToolFrame } from '#toolkit/parts.jsx'
import classes from './TierList.module.css'
import {
  EMPTY,
  MOST,
  POOL,
  SAMPLE,
  TIERS,
  addItems,
  countItems,
  listText,
  moveItem,
  placeName,
  removeItem,
  startOver,
} from './tool.js'

function Row({ place, label, color, items, selected, over, onPlace, onSelect, onDrag, onOver }) {
  return (
    <div
      className={`${classes.row} ${over ? classes.over : ''}`}
      role="group"
      aria-label={place === POOL ? 'Not ranked' : `Tier ${place}`}
      data-place={place}
      onDragOver={(event) => {
        // Saying so is what allows a drop here.
        event.preventDefault()
        onOver(place)
      }}
      onDragLeave={() => onOver(null)}
      onDrop={(event) => {
        event.preventDefault()
        onPlace(place)
      }}
    >
      <button
        type="button"
        className={`${classes.place} ${place === POOL ? classes.pool : ''}`}
        style={{ background: color }}
        disabled={selected === null}
        aria-label={`${label}: move the selected item here`}
        onClick={() => onPlace(place)}
      >
        {label}
      </button>
      <ul className={classes.items}>
        {items.map((item) => (
          <li key={item}>
            <Button
              size="compact-md"
              variant={selected === item ? 'filled' : 'default'}
              aria-pressed={selected === item}
              draggable
              onDragStart={(event) => {
                // Firefox starts a drag only when it carries something.
                event.dataTransfer?.setData('text/plain', item)
                onDrag(item)
              }}
              onClick={() => onSelect(selected === item ? null : item)}
            >
              {item}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function TierListMaker() {
  const [list, setList] = useState(EMPTY)
  const [draft, setDraft] = useState('')
  const [selected, setSelected] = useState(null)
  const [over, setOver] = useState(null)
  const [said, setSaid] = useState('')
  const count = countItems(list)

  const add = () => {
    setList(addItems(list, draft))
    setDraft('')
  }
  const place = (where) => {
    setOver(null)
    if (selected === null) return
    setList(moveItem(list, selected, where))
    setSaid(`${selected} is now in ${placeName(where)}.`)
    setSelected(null)
  }
  const remove = () => {
    setList(removeItem(list, selected))
    setSaid(`${selected} is deleted.`)
    setSelected(null)
  }
  const row = {
    selected,
    onPlace: place,
    onSelect: setSelected,
    onDrag: setSelected,
    onOver: setOver,
  }

  return (
    <ToolFrame>
      <Group align="flex-end" gap="xs">
        <TextInput
          label="New items"
          description="One name, or several with commas between them."
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => event.key === 'Enter' && add()}
          style={{ flex: 1, minWidth: 200 }}
        />
        <Button onClick={add} disabled={draft.trim() === '' || count >= MOST}>
          Add
        </Button>
      </Group>
      <Text size="sm" c="dimmed">
        Select an item, then press the letter of the tier it belongs in. With a mouse you can also
        drag it there.
      </Text>
      <div className={classes.board}>
        {TIERS.map((tier) => (
          <Row
            key={tier.id}
            place={tier.id}
            label={tier.id}
            color={tier.color}
            items={list[tier.id]}
            over={over === tier.id}
            {...row}
          />
        ))}
        <Row place={POOL} label="Not ranked" items={list[POOL]} over={over === POOL} {...row} />
      </div>
      <div>
        <Text size="sm" c="dimmed" data-output="count">
          {count === 0
            ? 'Nothing to rank yet.'
            : `${count} ${count === 1 ? 'item' : 'items'}, ${count - list[POOL].length} ranked.`}
        </Text>
        <Text size="sm" c="dimmed" aria-live="polite" data-output="announcement" mih="1.55em">
          {said}
        </Text>
      </div>
      <Group gap="xs">
        <CopyResult value={listText(list)} name="tier list" />
        <Button variant="default" onClick={remove} disabled={selected === null}>
          Delete the selected item
        </Button>
        <Button
          variant="default"
          disabled={count === list[POOL].length}
          onClick={() => {
            setList(startOver(list))
            setSelected(null)
            setSaid('Every item is unranked again.')
          }}
        >
          Start over
        </Button>
      </Group>
      <ExampleBlock
        settings="Six fruits to rank."
        onTry={() => {
          setList(addItems(EMPTY, SAMPLE))
          setSelected(null)
        }}
      />
    </ToolFrame>
  )
}
