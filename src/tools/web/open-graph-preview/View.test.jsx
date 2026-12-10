import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import OpenGraphPreview from './View.jsx'

const shown = (id) => document.querySelector(`[data-output="${id}"]`)
const html = () => screen.getByRole('textbox', { name: 'HTML of the page, or only its <head>' })

const fileInput = () => document.querySelector('input[type="file"]')
const choose = (file) => fireEvent.change(fileInput(), { target: { files: [file] } })
const photo = new File([new Uint8Array(2048)], 'bags.png', { type: 'image/png' })
/** Tells the page the size of a picture, as the browser does once it has read it. */
const loaded = (image, width, height) => {
  Object.defineProperties(image, {
    naturalWidth: { value: width, configurable: true },
    naturalHeight: { value: height, configurable: true },
  })
  fireEvent.load(image)
}

// jsdom does not lend addresses to files.
beforeEach(() => {
  let count = 0
  URL.createObjectURL = vi.fn(() => `blob:picture-${++count}`)
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  delete URL.createObjectURL
  delete URL.revokeObjectURL
})

describe('OpenGraphPreview', () => {
  it('shows the cards of the example, with nothing to fix', async () => {
    renderWithTheme(<OpenGraphPreview />)
    expect(shown('card')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(shown('card')).not.toBeNull())
    const card = within(shown('card'))
    expect(card.getByText('Handmade Leather Bags & Wallets')).toBeInTheDocument()
    expect(card.getByText('Example Shop')).toBeInTheDocument()
    expect(card.getByText('https://www.example.com/img/bags-1200x630.jpg')).toBeInTheDocument()
    expect(within(shown('x')).getByText('example.com')).toBeInTheDocument()
    expect(screen.getByText('Nothing is missing')).toBeInTheDocument()
    expect(shown('tags').querySelectorAll('tbody tr')).toHaveLength(10)
    // The picture is described, never loaded.
    expect(document.querySelector('img')).toBeNull()
  })

  it('lists what is missing, and shows a small card on X without a card tag', async () => {
    renderWithTheme(<OpenGraphPreview />)
    await userEvent.click(html())
    await userEvent.paste('<title>Bags</title><meta property="og:image" content="">')
    await vi.waitFor(() => expect(shown('x')).not.toBeNull())
    expect(within(shown('card')).getByText('Bags')).toBeInTheDocument()
    expect(within(shown('card')).getByText('No picture')).toBeInTheDocument()
    expect(within(shown('card')).getByText('the address of the page')).toBeInTheDocument()
    expect(within(shown('card')).queryByText(/description/)).toBeNull()
    expect(screen.getByText('What to fix')).toBeInTheDocument()
    expect(shown('problems')).toHaveTextContent('og:image is missing')
    expect(shown('problems')).toHaveTextContent('twitter:card is missing')
    expect(shown('tags')).toHaveTextContent('og:image(empty)')
  })

  it('shows a card without a title', async () => {
    renderWithTheme(<OpenGraphPreview />)
    await userEvent.click(html())
    await userEvent.paste('<meta name="description" content="Only this">')
    await vi.waitFor(() => expect(shown('card')).not.toBeNull())
    expect(within(shown('card')).getByText('No title')).toBeInTheDocument()
    expect(within(shown('card')).getByText('Only this')).toBeInTheDocument()
  })

  it('shows a picture chosen from the computer in the cards, and what to fix about it', async () => {
    renderWithTheme(<OpenGraphPreview />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(shown('card')).not.toBeNull())
    expect(shown('picture')).toBeNull()
    choose(photo)
    const pictures = await screen.findAllByRole('img', {
      name: 'bags.png, cut as this card cuts it',
    })
    expect(pictures).toHaveLength(2)
    expect(pictures[0]).toHaveAttribute('src', 'blob:picture-1')
    expect(within(shown('card')).queryByText(/bags-1200x630/)).toBeNull()

    loaded(pictures[0], 1200, 1200)
    expect(shown('picture')).toHaveTextContent('bags.png: 1200 × 1200 pixels, 2 KB')
    expect(shown('picture')).toHaveTextContent('about 48% of its height is cut off')

    // Another file takes its place, and the first address is handed back.
    choose(new File([new Uint8Array(10)], 'wide.jpg', { type: 'image/jpeg' }))
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:picture-1')
    const [wide] = await screen.findAllByRole('img', { name: 'wide.jpg, cut as this card cuts it' })
    expect(shown('picture')).toBeNull()
    loaded(wide, 1200, 630)
    expect(shown('picture')).toHaveTextContent('wide.jpg: 1200 × 630 pixels, 10 bytes')
    expect(shown('picture')).toHaveTextContent('Its size and shape are what the cards ask for.')
  })

  it('refuses a file that is not a picture, or that the browser cannot show', async () => {
    renderWithTheme(<OpenGraphPreview />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(shown('card')).not.toBeNull())
    choose(photo)
    await screen.findAllByRole('img')
    choose(new File(['hello'], 'notes.txt', { type: 'text/plain' }))
    expect(await screen.findByText('notes.txt is not a picture.')).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
    expect(within(shown('card')).getByText(/bags-1200x630/)).toBeInTheDocument()

    choose(new File(['not really'], 'broken.png', { type: 'image/png' }))
    const [broken] = await screen.findAllByRole('img')
    expect(screen.queryByText('notes.txt is not a picture.')).toBeNull()
    fireEvent.error(broken)
    expect(
      await screen.findByText('broken.png is not a picture this browser can show.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
  })

  it('asks for no picture when the tags name none, and hands the address back on leaving', async () => {
    const { unmount } = renderWithTheme(<OpenGraphPreview />)
    await userEvent.click(html())
    await userEvent.paste('<title>Bags</title>')
    await vi.waitFor(() => expect(shown('card')).not.toBeNull())
    expect(fileInput()).toBeNull()

    await userEvent.clear(html())
    await userEvent.click(html())
    await userEvent.paste('<meta property="og:image" content="https://example.com/a.png">')
    await vi.waitFor(() => expect(fileInput()).not.toBeNull())
    choose(photo)
    await screen.findAllByRole('img')
    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:picture-1')
  })
})
