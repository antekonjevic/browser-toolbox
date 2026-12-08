import { MantineProvider } from '@mantine/core'
import { render } from '@testing-library/react'
import { theme } from '../src/theme.js'

/** Renders a component inside the site's Mantine theme, with transitions off. */
export function renderWithTheme(ui) {
  return render(
    <MantineProvider theme={theme} env="test">
      {ui}
    </MantineProvider>,
  )
}
