import { Chip, Group, SimpleGrid, Text, TextInput, Textarea } from '@mantine/core'
import { useId } from 'react'
import { Field } from './Fields.jsx'

/** Several choices at once, as chips. The value is the list of chosen values. */
function Chips({ field, value, onChange }) {
  const labelId = useId()
  return (
    <div role="group" aria-labelledby={labelId}>
      <Text id={labelId} component="div" size="sm" fw={500} mb={6}>
        {field.label}
      </Text>
      <Chip.Group multiple value={value} onChange={onChange}>
        <Group gap={6}>
          {field.data.map((item) => (
            <Chip key={item.value} value={item.value} size="sm" variant="outline">
              {item.label}
            </Chip>
          ))}
        </Group>
      </Chip.Group>
    </div>
  )
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i

/**
 * A color as text (#rrggbb, or whatever the tool accepts), with the browser's
 * own color picker beside it.
 */
function Color({ field, value, error, onChange }) {
  return (
    <TextInput
      label={field.label}
      description={field.description}
      error={error}
      value={value}
      placeholder="#rrggbb"
      autoComplete="off"
      spellCheck={false}
      onChange={(event) => onChange(event.currentTarget.value)}
      leftSectionWidth={40}
      leftSection={
        <input
          type="color"
          aria-label={`Pick: ${field.label}`}
          // The picker only understands #rrggbb; it shows black for anything else.
          value={HEX_COLOR.test(value) ? value.toLowerCase() : '#000000'}
          onChange={(event) => onChange(event.currentTarget.value)}
          style={{
            width: 24,
            height: 24,
            padding: 0,
            border: 0,
            background: 'none',
            cursor: 'pointer',
          }}
        />
      }
    />
  )
}

/**
 * One form field: the types forms add, any of the types in Fields.jsx, or a
 * type of the tool's own, drawn by the component `types` gives for it.
 */
export function FormField({ field, value, error, onChange, types = {} }) {
  const common = { label: field.label, description: field.description, error }
  const Own = types[field.type]
  if (Own) return <Own field={field} value={value} error={error} onChange={onChange} />
  switch (field.type) {
    case 'textarea':
      return (
        <Textarea
          {...common}
          value={value}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.currentTarget.value)}
          autosize
          minRows={field.rows ?? 3}
          maxRows={12}
          spellCheck={false}
          autoComplete="off"
        />
      )
    case 'color':
      return <Color field={field} value={value} error={error} onChange={onChange} />
    case 'datetime':
    case 'date':
      return (
        <TextInput
          {...common}
          type={field.type === 'date' ? 'date' : 'datetime-local'}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )
    case 'chips':
      return <Chips field={field} value={value} onChange={onChange} />
    default:
      return <Field field={field} value={value} error={error} onChange={onChange} />
  }
}

const WIDE = ['textarea', 'chips', 'items']

/**
 * A form: two columns on wide screens; long fields take the full width, unless
 * a field says otherwise with `wide`.
 */
export function FormFields({ fields, state, errors = {}, onChange, types }) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" style={{ alignItems: 'end' }}>
      {fields.map((field) => (
        <div
          key={field.id}
          style={(field.wide ?? WIDE.includes(field.type)) ? { gridColumn: '1 / -1' } : undefined}
        >
          <FormField
            field={field}
            value={state[field.id]}
            error={errors[field.id]}
            onChange={(value) => onChange({ ...state, [field.id]: value })}
            types={types}
          />
        </div>
      ))}
    </SimpleGrid>
  )
}
