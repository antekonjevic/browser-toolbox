import { ActionIcon, Button, Group, TextInput } from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import classes from './Document.module.css'
import { emptyLine } from './document.js'

/**
 * The lines of a document as a form field: a description, a quantity and a
 * unit price on each, with buttons to add and remove lines. The value is the
 * list of lines, with the numbers as they were typed.
 */
export function ItemsField({ field, value, onChange }) {
  const edit = (index, key, text) =>
    onChange(value.map((row, at) => (at === index ? { ...row, [key]: text } : row)))
  const input = (index, key, name, more) => (
    <TextInput
      aria-label={`${name}, line ${index + 1}`}
      placeholder={name}
      value={value[index][key]}
      onChange={(event) => edit(index, key, event.currentTarget.value)}
      autoComplete="off"
      {...more}
    />
  )
  return (
    <fieldset className={classes.items}>
      <legend>{field.label}</legend>
      {value.map((row, index) => (
        <div key={index} className={classes.row} data-line={index + 1}>
          {input(index, 'description', 'Description', { className: classes.description })}
          {input(index, 'quantity', 'Quantity', { inputMode: 'decimal' })}
          {input(index, 'price', 'Unit price', { inputMode: 'decimal' })}
          <ActionIcon
            variant="default"
            size={36}
            aria-label={`Remove line ${index + 1}`}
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
          onClick={() => onChange([...value, emptyLine()])}
        >
          Add a line
        </Button>
      </Group>
    </fieldset>
  )
}
