import { ActionIcon, Button, Group, TextInput } from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { StatsTool } from '#toolkit/StatsTool.jsx'
import classes from './Shifts.module.css'
import * as tool from './tool.js'

/** The shifts as rows: when each starts and ends, and the break taken in it. */
function ShiftsField({ field, value, onChange }) {
  const edit = (index, key, text) =>
    onChange(value.map((row, at) => (at === index ? { ...row, [key]: text } : row)))
  const input = (index, key, name, more) => (
    <TextInput
      aria-label={`${name}, shift ${index + 1}`}
      value={value[index][key]}
      onChange={(event) => edit(index, key, event.currentTarget.value)}
      autoComplete="off"
      {...more}
    />
  )
  return (
    <fieldset className={classes.shifts}>
      <legend>{field.label}</legend>
      <p className={classes.hint}>{field.description}</p>
      <div className={`${classes.row} ${classes.heading}`} aria-hidden="true">
        <span />
        <span>Start</span>
        <span>End</span>
        <span>Break (minutes)</span>
        <span />
      </div>
      {value.map((row, index) => (
        <div key={index} className={classes.row} data-shift={index + 1}>
          <span className={classes.number} aria-hidden="true">
            {index + 1}
          </span>
          {input(index, 'start', 'Start', { type: 'time' })}
          {input(index, 'end', 'End', { type: 'time' })}
          {input(index, 'rest', 'Break in minutes', { inputMode: 'decimal', placeholder: '0' })}
          <ActionIcon
            variant="default"
            size={36}
            aria-label={`Remove shift ${index + 1}`}
            disabled={value.length === 1}
            onClick={() => onChange(value.filter((_, at) => at !== index))}
          >
            <IconTrash size={16} />
          </ActionIcon>
        </div>
      ))}
      <Group>
        <Button
          variant="default"
          leftSection={<IconPlus size={16} />}
          onClick={() => onChange([...value, tool.emptyShift()])}
        >
          Add a shift
        </Button>
      </Group>
    </fieldset>
  )
}

export default function TimeCardCalculator() {
  return <StatsTool tool={tool} fieldTypes={{ items: ShiftsField }} />
}
