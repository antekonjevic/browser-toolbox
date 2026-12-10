import {
  Group,
  NativeSelect,
  SegmentedControl,
  Switch,
  Text,
  TextInput,
  Textarea,
} from '@mantine/core'
import { useId } from 'react'

/** One option or input field, of any type in FIELD_TYPES (fields.js). */
export function Field({ field, value, error, onChange }) {
  const labelId = useId()
  switch (field.type) {
    case 'switch':
      return (
        <Switch
          label={field.label}
          checked={value}
          onChange={(event) => onChange(event.currentTarget.checked)}
        />
      )
    case 'select':
      return (
        <NativeSelect
          label={field.label}
          data={field.data}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )
    case 'segmented':
      return (
        <div>
          <Text id={labelId} component="div" size="sm" fw={500} mb={4}>
            {field.label}
          </Text>
          <SegmentedControl
            aria-labelledby={labelId}
            data={field.data}
            value={value}
            onChange={onChange}
          />
        </div>
      )
    // Several lines, such as a list of numbers: it takes the full width of the row.
    case 'textarea':
      return (
        <Textarea
          label={field.label}
          description={field.description}
          error={error}
          value={value}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.currentTarget.value)}
          autosize
          minRows={field.rows ?? 3}
          maxRows={12}
          spellCheck={false}
          autoComplete="off"
          w="100%"
        />
      )
    case 'datetime':
    case 'date':
      return (
        <TextInput
          label={field.label}
          description={field.description}
          error={error}
          type={field.type === 'date' ? 'date' : 'datetime-local'}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )
    default:
      return (
        <TextInput
          label={field.label}
          value={value}
          error={error}
          placeholder={field.placeholder}
          description={field.description}
          // Number fields are text fields, so "1,000" and "-" can be typed freely.
          inputMode={field.type === 'number' ? 'decimal' : undefined}
          autoComplete="off"
          w={field.type === 'number' ? 180 : undefined}
          rightSection={
            field.suffix && (
              <Text size="sm" c="dimmed" aria-hidden>
                {field.suffix.trim()}
              </Text>
            )
          }
          rightSectionPointerEvents="none"
          rightSectionWidth={field.suffix ? 16 + field.suffix.trim().length * 8 : undefined}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )
  }
}

/** A row of fields. Switches line up with the bottom of the text fields. */
export function Fields({ fields, state, errors = {}, onChange }) {
  if (fields.length === 0) return null
  return (
    <Group gap="md" align="flex-end">
      {fields.map((field) => (
        <Field
          key={field.id}
          field={field}
          value={state[field.id]}
          error={errors[field.id]}
          onChange={(value) => onChange({ ...state, [field.id]: value })}
        />
      ))}
    </Group>
  )
}

/** Describes example settings in words, such as "URL-safe: on". */
export function describeSettings(fields, values = {}) {
  return fields
    .filter((field) => field.id in values)
    .map((field) => {
      const value = values[field.id]
      if (field.type === 'switch') return `${field.label}: ${value ? 'on' : 'off'}`
      const label = (one) => field.data?.find((item) => item.value === one)?.label ?? one
      const text = Array.isArray(value) ? value.map(label).join(' + ') : label(value)
      return `${field.label}: ${text}${field.suffix ?? ''}`
    })
    .join(', ')
}
