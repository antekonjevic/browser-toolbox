import { Button, Group, NativeSelect, Stack, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import { useMediaStream } from '#toolkit/useMediaStream.js'
import classes from './Meter.module.css'
import { START, describe, listen, meter, outputs } from './tool.js'

// How often the level is read, and how long a recording runs at most (milliseconds).
const EVERY = 50
const LONGEST = 5000

export default function MicrophoneTest() {
  const { stream, error, busy, devices, start, stop } = useMediaStream('microphone')
  const [test, setTest] = useState(START)
  const [recording, setRecording] = useState(false)
  // The address of the last recording, which lives in this page's memory.
  const [clip, setClip] = useState(null)
  const recorder = useRef(null)
  const address = useRef(null)

  // Listens to the microphone. It is not connected to the speakers, so nothing howls.
  useEffect(() => {
    if (!stream || !window.AudioContext) return undefined
    const context = new window.AudioContext()
    if (context.state === 'suspended') context.resume()
    const source = context.createMediaStreamSource(stream)
    const analyser = context.createAnalyser()
    analyser.fftSize = 2048
    source.connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples)
      setTest((before) => listen(before, samples))
    }, EVERY)
    return () => {
      clearInterval(timer)
      source.disconnect()
      context.close()
      // A recording that is still running ends with the microphone, and is kept.
      if (recorder.current?.state === 'recording') recorder.current.stop()
    }
  }, [stream])

  // The last recording is given up when the tool leaves the page.
  useEffect(() => () => URL.revokeObjectURL(address.current), [])

  function begin(deviceId) {
    setTest(START)
    start(deviceId)
  }

  function record() {
    const parts = []
    const next = new MediaRecorder(stream)
    const timer = setTimeout(() => next.stop(), LONGEST)
    next.ondataavailable = (event) => parts.push(event.data)
    next.onstop = () => {
      clearTimeout(timer)
      URL.revokeObjectURL(address.current)
      address.current = URL.createObjectURL(new Blob(parts, { type: next.mimeType }))
      setClip(address.current)
      setRecording(false)
    }
    next.start()
    recorder.current = next
    setRecording(true)
  }

  const [track] = stream?.getTracks() ?? []
  const settings = track?.getSettings()
  const level = meter(test)

  return (
    <ToolFrame>
      <Text size="sm">
        Switch your microphone on and say something: the bar shows how loud you arrive. Nothing you
        say leaves this page. Nothing is sent anywhere, and a recording you make here is gone when
        you close or reload the page.
      </Text>
      <Group align="flex-end">
        {stream ? (
          <Button onClick={stop}>Stop the microphone</Button>
        ) : (
          <Button onClick={() => begin()} loading={busy}>
            Start the microphone
          </Button>
        )}
        {stream && devices.length > 1 && (
          <NativeSelect
            label="Microphone"
            data={devices}
            value={settings.deviceId}
            onChange={(event) => begin(event.currentTarget.value)}
          />
        )}
      </Group>
      <ToolMessage error={error} />
      {stream && (
        <>
          <Stack gap={4}>
            <Text size="sm" fw={500} id="microphone-level">
              Level
            </Text>
            <div
              className={classes.meter}
              role="meter"
              aria-labelledby="microphone-level"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={level.now}
              aria-valuetext={level.text}
            >
              <div className={classes.bar} style={{ width: `${level.now}%` }} />
              <div className={classes.mark} style={{ left: `${level.loudest}%` }} />
            </div>
            <Text size="xs" c="dimmed">
              The bar runs from very quiet on the left to the loudest the microphone can take on the
              right. The line marks the loudest moment so far.
            </Text>
          </Stack>
          <Stats outputs={outputs} values={describe(test, settings, track.label)} />
          {typeof MediaRecorder === 'function' && (
            <Group>
              {recording ? (
                <Button variant="default" onClick={() => recorder.current.stop()}>
                  Stop recording
                </Button>
              ) : (
                <Button variant="default" onClick={record}>
                  Record 5 seconds
                </Button>
              )}
            </Group>
          )}
        </>
      )}
      {clip && (
        <Stack gap={4}>
          <Text size="sm" fw={500} id="microphone-recording">
            Your recording
          </Text>
          <audio
            className={classes.audio}
            src={clip}
            controls
            aria-labelledby="microphone-recording"
          />
          <Text size="xs" c="dimmed">
            Play it to hear how you sound to others. Use headphones while you record, or the
            microphone hears the playback too.
          </Text>
        </Stack>
      )}
    </ToolFrame>
  )
}
