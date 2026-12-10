import { Button, Group, NativeSelect } from '@mantine/core'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createReader, localVoices, startVoice, voiceGroups } from '#lib/audio/speech.js'
import { Field } from '#toolkit/Fields.jsx'
import { Highlights } from '#toolkit/Highlights.jsx'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { SliderField } from '#toolkit/SliderField.jsx'
import { ToolError } from '#toolkit/tool-error.js'
import {
  NO_SPEECH,
  NO_VOICE,
  PITCH,
  SPEED,
  START_VOLUME,
  TEXT_FIELD,
  markedText,
  pitchText,
  progressText,
  readText,
  speedText,
  voiceProblem,
} from './tool.js'

const NONE = []
// The voices the browser lists, as the list that was last handed out: a new
// list only when the voices have changed, as React asks of a store.
let listed = { key: '', voices: NONE }

function deviceVoices() {
  const voices = localVoices(globalThis.speechSynthesis?.getVoices() ?? NONE)
  const key = voices.map((voice) => voice.voiceURI).join('\n')
  if (key !== listed.key) listed = { key, voices }
  return listed.voices
}

// Browsers load their voices after the page; they say so when the list is there.
function onVoices(changed) {
  const synth = globalThis.speechSynthesis
  synth?.addEventListener('voiceschanged', changed)
  return () => synth?.removeEventListener('voiceschanged', changed)
}

export default function TextToSpeech() {
  const voices = useSyncExternalStore(onVoices, deviceVoices, () => NONE)
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState(null)
  const [speed, setSpeed] = useState(SPEED.start)
  const [pitch, setPitch] = useState(PITCH.start)
  const [volume, setVolume] = useState(START_VOLUME)
  // While it reads: the text as it was when reading began, its pieces, and where it is.
  const [reading, setReading] = useState(null)
  const [error, setError] = useState(null)
  const reader = useRef(null)
  const settings = useRef(null)

  const language = globalThis.navigator?.language ?? 'en'
  const voice = voices.find((each) => each.voiceURI === chosen) ?? startVoice(voices, language)

  // The reader asks for the settings before each piece: it gets the newest ones.
  useEffect(() => {
    settings.current = { voice, rate: speed, pitch, volume: volume / 100 }
  })
  useEffect(() => () => reader.current?.stop(), [])

  const read = () => {
    const synth = globalThis.speechSynthesis
    if (!synth || !voice) {
      setError(new ToolError(synth ? NO_VOICE : NO_SPEECH))
      return
    }
    try {
      const parts = readText(text)
      reader.current ??= createReader(synth, globalThis.SpeechSynthesisUtterance, {
        settings: () => settings.current,
        onPart: (index) => setReading((was) => was && { ...was, index }),
        onEnd: () => setReading(null),
        onError: (code) => {
          setReading(null)
          setError(new ToolError(voiceProblem(code)))
        },
      })
      setReading({ text, parts, index: 0, paused: false })
      setError(null)
      reader.current.read(text, parts)
    } catch (problem) {
      setError(problem)
    }
  }
  const pause = () => {
    reader.current.pause()
    setReading({ ...reading, paused: true })
  }
  const resume = () => {
    reader.current.resume()
    setReading({ ...reading, paused: false })
  }
  const stop = () => {
    reader.current.stop()
    setReading(null)
  }

  return (
    <ToolFrame>
      <Field field={TEXT_FIELD} value={text} onChange={setText} />
      <NativeSelect
        label="Voice"
        description={
          voices.length === 0
            ? 'No voice was found on this device'
            : `${voices.length} ${voices.length === 1 ? 'voice speaks' : 'voices speak'} on this device`
        }
        data={voiceGroups(voices, language)}
        value={voice?.voiceURI ?? ''}
        onChange={(event) => setChosen(event.currentTarget.value)}
        disabled={voices.length === 0}
        maw={420}
      />
      <SliderField
        label="Speed"
        text={speedText(speed)}
        value={speed}
        onChange={setSpeed}
        {...SPEED}
      />
      <SliderField
        label="Pitch"
        text={pitchText(pitch)}
        value={pitch}
        onChange={setPitch}
        {...PITCH}
      />
      <SliderField label="Volume" text={`${volume}%`} value={volume} onChange={setVolume} />
      <Group>
        {!reading && <Button onClick={read}>Read aloud</Button>}
        {reading && (
          <>
            <Button onClick={reading.paused ? resume : pause}>
              {reading.paused ? 'Go on' : 'Pause'}
            </Button>
            <Button variant="default" onClick={stop}>
              Stop
            </Button>
          </>
        )}
      </Group>
      {reading && (
        <Highlights
          label={progressText(reading.index, reading.parts.length)}
          parts={markedText(reading.text, reading.parts, reading.index)}
        />
      )}
      <ToolMessage error={error} />
    </ToolFrame>
  )
}
