import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeAudio } from '../../../../tests/fake-audio.js'
import { renderWithTheme } from '../../../../tests/render.jsx'
import BrownNoiseGenerator from '../brown-noise-generator/View.jsx'
import PinkNoiseGenerator from '../pink-noise-generator/View.jsx'
import WhiteNoiseGenerator from './View.jsx'

/** How much a sample differs from the one before it, on average. */
const roughness = (samples) =>
  samples.reduce((sum, s, i) => sum + (i > 0 ? Math.abs(s - samples[i - 1]) : 0), 0) /
  samples.length

describe('the noise generators', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('each play their own color', () => {
    const rough = [WhiteNoiseGenerator, PinkNoiseGenerator, BrownNoiseGenerator].map((View) => {
      const { Context, made } = fakeAudio()
      vi.stubGlobal('AudioContext', Context)
      const { unmount } = renderWithTheme(<View />)
      fireEvent.click(screen.getByRole('button', { name: 'Play' }))
      const [source] = made[0].all('source')
      expect(source.loop).toBe(true)
      unmount()
      return roughness(source.buffer.getChannelData(0))
    })
    // White is the roughest, brown the smoothest.
    expect(rough[0]).toBeGreaterThan(rough[1] * 2)
    expect(rough[1]).toBeGreaterThan(rough[2] * 5)
  })
})
