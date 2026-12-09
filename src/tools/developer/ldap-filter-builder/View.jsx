import { ActionIcon, Button, Group, NativeSelect, TextInput } from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { FormTool } from '#toolkit/FormTool.jsx'
import classes from './Conditions.module.css'
import * as tool from './tool.js'

const OPERATOR_DATA = tool.OPERATORS.map(([value, label]) => ({ value, label }))
const takesValue = (operator) => tool.OPERATORS.find(([id]) => id === operator)[2]

/** The conditions as rows: an attribute, how it is compared, and a value. */
function ConditionsField({ field, value, onChange }) {
  const edit = (index, key, text) =>
    onChange(value.map((row, at) => (at === index ? { ...row, [key]: text } : row)))
  return (
    <fieldset className={classes.conditions}>
      <legend>{field.label}</legend>
      {value.map((row, index) => (
        <div key={index} className={classes.row} data-condition={index + 1}>
          <TextInput
            aria-label={`Attribute, condition ${index + 1}`}
            placeholder="Attribute, such as cn"
            value={row.attribute}
            onChange={(event) => edit(index, 'attribute', event.currentTarget.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <NativeSelect
            aria-label={`Comparison, condition ${index + 1}`}
            data={OPERATOR_DATA}
            value={row.operator}
            onChange={(event) => edit(index, 'operator', event.currentTarget.value)}
          />
          <TextInput
            className={classes.value}
            aria-label={`Value, condition ${index + 1}`}
            placeholder={takesValue(row.operator) ? 'Value' : 'No value needed'}
            value={row.value}
            disabled={!takesValue(row.operator)}
            onChange={(event) => edit(index, 'value', event.currentTarget.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <ActionIcon
            variant="default"
            size={36}
            aria-label={`Remove condition ${index + 1}`}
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
          onClick={() => onChange([...value, tool.emptyCondition()])}
        >
          Add a condition
        </Button>
      </Group>
    </fieldset>
  )
}

export default function LdapFilterBuilder() {
  return <FormTool tool={tool} fieldTypes={{ items: ConditionsField }} />
}
