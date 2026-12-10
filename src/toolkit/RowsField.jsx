import { ActionIcon, Button, Group, TextInput } from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import classes from './RowsField.module.css'

/**
 * A list of rows as one form field, for a tool's `items` field type.
 * `field.columns` is [{ key, label, name? }]: a text box in every row for
 * each, and `name: true` for one that takes words and not a number.
 * `field.empty()` gives a new row. The cells hold what was typed; the tool
 * reads the numbers itself, so it can tell an empty row from a wrong one.
 */
export function RowsField({ field, value, onChange }) {
  const edit = (index, key, text) =>
    onChange(value.map((row, at) => (at === index ? { ...row, [key]: text } : row)))
  // A first column of names gets more of the width than the numbers after it.
  const layout = {
    'data-cells': field.columns.length,
    'data-named': field.columns[0].name ? '' : undefined,
  }
  return (
    <fieldset className={classes.rows}>
      <legend>{field.label}</legend>
      {field.description && <p className={classes.hint}>{field.description}</p>}
      <div className={`${classes.row} ${classes.heading}`} {...layout} aria-hidden="true">
        <span />
        {field.columns.map((column) => (
          <span key={column.key}>{column.label}</span>
        ))}
        <span />
      </div>
      {value.map((row, index) => (
        <div key={index} className={classes.row} {...layout} data-row={index + 1}>
          <span className={classes.number} aria-hidden="true">
            {index + 1}
          </span>
          {field.columns.map((column) => (
            <TextInput
              key={column.key}
              aria-label={`${column.label}, row ${index + 1}`}
              value={row[column.key]}
              onChange={(event) => edit(index, column.key, event.currentTarget.value)}
              inputMode={column.name ? undefined : 'decimal'}
              autoComplete="off"
            />
          ))}
          <ActionIcon
            variant="default"
            size={36}
            aria-label={`Remove row ${index + 1}`}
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
          onClick={() => onChange([...value, field.empty()])}
        >
          Add a row
        </Button>
      </Group>
    </fieldset>
  )
}
