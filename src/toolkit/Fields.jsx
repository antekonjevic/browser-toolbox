import {
  Group,
  NativeSelect,
  SegmentedControl,
  Switch,
  Text,
  TextInput,
  Textarea,
} from '@mantine/core'
import { useEffect, useId, useRef, useState } from 'react'

/**
 * A few choices in a row. Where the row is wider than its place, as on a
 * phone, the choices stand below each other, so that the page never has to be
 * scrolled sideways.
 */
// One under the other, a choice may still be longer than the screen is wide
// (a long label in a wide font on a narrow phone): it then takes several lines.
const STACKED = { root: { maxWidth: '100%' }, label: { whiteSpace: 'normal' } }

function Choices({ field, value, onChange }) {
  const labelId = useId()
  const place = useRef(null)
  const [stacked, setStacked] = useState(false)
  // How wide the row is, known from the last time the choices stood in a row.
  const row = useRef({ stacked: false, width: 0 })
  useEffect(() => {
    const box = place.current
    const fit = () => {
      if (!row.current.stacked) row.current.width = box.lastElementChild.offsetWidth
      row.current.stacked = row.current.width > box.clientWidth
      setStacked(row.current.stacked)
    }
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  return (
    // Never wider than the row it is in, so that its width is the room there is.
    <div ref={place} style={{ minWidth: 0, maxWidth: '100%' }}>
      <Text id={labelId} component="div" size="sm" fw={500} mb={4}>
        {field.label}
      </Text>
      <SegmentedControl
        aria-labelledby={labelId}
        data={field.data}
        value={value}
        onChange={onChange}
        orientation={stacked ? 'vertical' : 'horizontal'}
        styles={stacked ? STACKED : undefined}
      />
    </div>
  )
}

/** One option or input field, of any type in FIELD_TYPES (fields.js). */
export function Field({ field, value, error, onChange }) {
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
      return <Choices field={field} value={value} onChange={onChange} />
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
