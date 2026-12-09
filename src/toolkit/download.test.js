// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadBlob, downloadText } from './download.js'

describe('downloads', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    delete URL.createObjectURL
    delete URL.revokeObjectURL
  })

  it('clicks a link to the file, then lets go of it', () => {
    vi.useFakeTimers()
    URL.createObjectURL = vi.fn(() => 'blob:mock')
    URL.revokeObjectURL = vi.fn()
    const clicked = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      clicked.push({ href: this.href, download: this.download, inPage: this.isConnected })
    })

    const blob = new Blob(['hi'])
    downloadBlob(blob, 'hello.txt')
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob)
    expect(clicked).toEqual([{ href: 'blob:mock', download: 'hello.txt', inPage: true }])
    expect(document.querySelector('a')).toBeNull()
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock')
  })

  it('makes a file from text', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:mock')
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    downloadText('<svg/>', 'a.svg', 'image/svg+xml')
    const [blob] = URL.createObjectURL.mock.calls[0]
    expect(blob.type).toBe('image/svg+xml')
    expect(await blob.text()).toBe('<svg/>')
    downloadText('x', 'a.txt')
    expect(URL.createObjectURL.mock.calls[1][0].type).toBe('text/plain')
  })
})
