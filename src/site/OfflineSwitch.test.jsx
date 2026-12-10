import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { tools } from './all-tools.js'
import { OfflineSwitch } from './OfflineSwitch.jsx'

// Stand-ins for the browser's service workers and stores. `registered` is the
// state: a worker that is installing, one that is active, or none.
function fakeBrowser(registered = null) {
  const container = new EventTarget()
  const browser = { registered, storeNames: new Set(['toolbox-v1', 'other']) }
  const registration = (worker) => ({
    installing: worker.state === 'activated' ? null : worker,
    active: worker.state === 'activated' ? worker : null,
    unregister: async () => {
      browser.registered = null
      worker.become('redundant')
    },
  })
  browser.newWorker = (state = 'installing') => {
    const worker = new EventTarget()
    worker.state = state
    worker.become = (next) => {
      worker.state = next
      worker.dispatchEvent(new Event('statechange'))
    }
    return worker
  }
  container.getRegistration = async () => browser.registered && registration(browser.registered)
  container.register = vi.fn(async () => {
    browser.registered ??= browser.newWorker()
    return registration(browser.registered)
  })
  browser.say = (done, total) =>
    container.dispatchEvent(
      Object.assign(new Event('message'), { data: { type: 'offline-progress', done, total } }),
    )
  browser.parts = () => ({
    container,
    stores: {
      keys: async () => [...browser.storeNames],
      delete: async (name) => browser.storeNames.delete(name),
    },
  })
  browser.container = container
  return browser
}

const theSwitch = () => screen.findByRole('switch', { name: 'Offline use' })
const MB = 1024 * 1024

describe('OfflineSwitch', () => {
  it('is not shown where there is no service worker, as while developing', async () => {
    renderWithTheme(<OfflineSwitch />)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })

  it('starts off, and says what switching on would store', async () => {
    const browser = fakeBrowser()
    renderWithTheme(<OfflineSwitch parts={browser.parts} />)
    expect(await theSwitch()).not.toBeChecked()
    expect(
      screen.getByText(
        `Keeps all ${tools.length} tools in this browser, about 4 MB, so that they also work without a connection.`,
      ),
    ).toBeInTheDocument()
    expect(await theSwitch()).toHaveAccessibleDescription(/^Keeps all \d+ tools in this browser/)
    expect(browser.container.register).not.toHaveBeenCalled()
  })

  it('downloads with its progress shown when switched on, then says it is stored', async () => {
    const user = userEvent.setup()
    const browser = fakeBrowser()
    renderWithTheme(<OfflineSwitch parts={browser.parts} />)
    await user.click(await theSwitch())

    expect(await theSwitch()).toBeChecked()
    expect(screen.getByText('Starting the download.')).toBeInTheDocument()
    const bar = screen.getByRole('progressbar', { name: 'Download for offline use' })
    expect(bar).toHaveAttribute('aria-valuenow', '0')
    await waitFor(() => expect(browser.container.register).toHaveBeenCalledWith('/sw.js'))

    browser.say(1.5 * MB, 3 * MB)
    expect(await screen.findByText('Downloading: 1.5 of 3.0 MB.')).toBeInTheDocument()
    expect(bar).toHaveAttribute('aria-valuenow', '50')

    browser.registered.become('activated')
    expect(
      await screen.findByText(
        `All ${tools.length} tools are stored in this browser and work without a connection. Switching off deletes them.`,
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(await theSwitch()).toBeChecked()
  })

  it('is on where the site is stored, and deletes the worker and its store when switched off', async () => {
    const user = userEvent.setup()
    const browser = fakeBrowser()
    browser.registered = browser.newWorker('activated')
    renderWithTheme(<OfflineSwitch parts={browser.parts} />)
    expect(await theSwitch()).toBeChecked()

    await user.click(await theSwitch())
    expect(await theSwitch()).not.toBeChecked()
    await waitFor(() => expect([...browser.storeNames]).toEqual(['other']))
    expect(browser.registered).toBeNull()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says so when the download fails, and tries again when switched on again', async () => {
    const user = userEvent.setup()
    const browser = fakeBrowser()
    renderWithTheme(<OfflineSwitch parts={browser.parts} />)
    await user.click(await theSwitch())
    await waitFor(() => expect(browser.container.register).toHaveBeenCalled())

    const worker = browser.registered
    browser.registered = null
    worker.become('redundant')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The download did not finish. What arrived is kept: switch on again to go on.',
    )
    expect(await theSwitch()).not.toBeChecked()

    await user.click(await theSwitch())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await waitFor(() => expect(browser.container.register).toHaveBeenCalledTimes(2))
    browser.registered.become('activated')
    await waitFor(async () => expect(await theSwitch()).toBeChecked())
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('stops a download that is switched off, without calling it a failure', async () => {
    const user = userEvent.setup()
    const browser = fakeBrowser()
    renderWithTheme(<OfflineSwitch parts={browser.parts} />)
    await user.click(await theSwitch())
    await waitFor(() => expect(browser.container.register).toHaveBeenCalled())

    await user.click(await theSwitch())
    await waitFor(() => expect(browser.registered).toBeNull())
    expect(await theSwitch()).not.toBeChecked()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect([...browser.storeNames]).toEqual(['other'])
  })

  it('goes on showing a download that was running when the page was loaded again', async () => {
    const browser = fakeBrowser()
    browser.registered = browser.newWorker('installing')
    renderWithTheme(<OfflineSwitch parts={browser.parts} />)
    expect(await theSwitch()).toBeChecked()
    await waitFor(() => expect(browser.container.register).toHaveBeenCalled())
    browser.say(3 * MB, 4 * MB)
    expect(await screen.findByText('Downloading: 3.0 of 4.0 MB.')).toBeInTheDocument()
  })
})
