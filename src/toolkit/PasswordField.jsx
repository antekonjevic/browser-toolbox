import { PasswordInput } from '@mantine/core'

/**
 * A text that is hidden as it is typed, with a button to show it: the field
 * type `password`. A form that has one brings this component as one of its
 * `fieldTypes`, so that the pages without a password do not load it.
 */
export function PasswordField({ field, value, error, onChange }) {
  return (
    <PasswordInput
      label={field.label}
      description={field.description}
      error={error}
      value={value}
      placeholder={field.placeholder}
      onChange={(event) => onChange(event.currentTarget.value)}
      // Not a login: a password manager has nothing to fill in or to save here.
      autoComplete="off"
      spellCheck={false}
      // The button that shows the password can be reached with the keyboard too.
      visibilityToggleFocusable
      visibilityToggleButtonProps={{ 'aria-label': `Show ${field.label.toLowerCase()}` }}
      w={280}
      maw="100%"
    />
  )
}
