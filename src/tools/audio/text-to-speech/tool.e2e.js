// Browser steps for text to speech (run by tests/e2e/tools.spec.js).

// The voices of a test machine differ, and some have none. The page gets a
// stand-in: three voices, one of them on a server, that write down what they
// were asked to say and have said it when the test calls window.endPiece().
function fakeVoices() {
  const voice = (name, lang, localService, standard = false) => ({
    name,
    lang,
    voiceURI: `test:${name}`,
    localService,
    default: standard,
  })
  const synth = new EventTarget()
  let speaking = null
  Object.assign(synth, {
    getVoices: () => [
      voice('Anna', 'de-DE', true),
      voice('Samantha', 'en-US', true, true),
      voice('Server voice', 'en-US', false),
    ],
    speak(piece) {
      window.spoken.push({
        text: piece.text,
        voice: piece.voice.name,
        rate: piece.rate,
        pitch: piece.pitch,
        volume: piece.volume,
      })
      speaking = piece
    },
    cancel() {
      speaking = null
    },
    pause() {},
    resume() {},
  })
  window.spoken = []
  window.endPiece = () => speaking?.onend()
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text
    }
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
}

export default async function textToSpeech({ page, expect, expectAccessible }) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const text = page.getByLabel('Text to read aloud', { exact: true })
  const voice = page.getByLabel('Voice', { exact: true })
  const spoken = () => page.evaluate(() => window.spoken)

  // With whatever voices this browser has: the page stands, and asks for a text.
  await button('Read aloud').click()
  await expect(page.locator('[data-tool-error]')).toBeVisible()

  await page.addInitScript(fakeVoices)
  await page.reload()
  await page.locator('[data-tool-area][data-ready]').waitFor()

  // The two voices of the device are offered; the one on a server is not.
  await expect(voice.locator('option')).toHaveText(['Samantha', 'Anna'])
  await expect(voice).toHaveValue('test:Samantha')
  await expect(page.getByText('2 voices speak on this device')).toBeVisible()

  const first = 'The first sentence of a text that is read in two pieces. '.repeat(3)
  const second = 'The second piece follows it without a word being lost. '.repeat(3)
  await text.fill(first + second)
  await button('Read aloud').click()
  await expect(page.getByText('Reading part 1 of 2')).toBeVisible()
  await expect(page.locator('[data-output="highlights"] mark')).toHaveText(first.trim())
  await expect(button('Pause')).toBeVisible()
  await expectAccessible(page)
  await page.evaluate(() => window.endPiece())
  await expect(page.getByText('Reading part 2 of 2')).toBeVisible()
  await expect(page.locator('[data-output="highlights"] mark')).toHaveText(second.trim())
  await page.evaluate(() => window.endPiece())
  await expect(button('Read aloud')).toBeVisible()
  expect(await spoken()).toEqual([
    { text: first, voice: 'Samantha', rate: 1, pitch: 1, volume: 1 },
    { text: second, voice: 'Samantha', rate: 1, pitch: 1, volume: 1 },
  ])

  // Another voice, faster and lower; stopped on the way.
  await voice.selectOption('test:Anna')
  await page.getByRole('slider', { name: 'Speed' }).focus()
  await page.keyboard.press('End')
  await page.getByRole('slider', { name: 'Pitch' }).focus()
  await page.keyboard.press('Home')
  await button('Read aloud').click()
  await expect(button('Stop')).toBeVisible()
  await button('Stop').click()
  await expect(button('Read aloud')).toBeVisible()
  expect((await spoken()).at(-1)).toEqual({
    text: first,
    voice: 'Anna',
    rate: 2,
    pitch: 0,
    volume: 1,
  })
  // Nothing more is said after Stop, whatever the voice still reports.
  await page.evaluate(() => window.endPiece())
  expect(await spoken()).toHaveLength(3)
}
