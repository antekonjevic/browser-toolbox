import { Button, Checkbox, Group, NativeSelect, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { downloadBlob } from '#toolkit/download.js'
import { ToolFrame, ToolMessage } from '#toolkit/parts.jsx'
import { Stats } from '#toolkit/StatsTool.jsx'
import { useMediaStream } from '#toolkit/useMediaStream.js'
import classes from './Camera.module.css'
import { METER, describe, frameSeen, outputs } from './tool.js'

/** The live picture of a camera that is on, with what is known about it. */
function Picture({ stream, mirrored }) {
  const video = useRef(null)
  const [picture, setPicture] = useState({ width: 0, height: 0 })
  const [measured, setMeasured] = useState(null)

  useEffect(() => {
    const element = video.current
    element.srcObject = stream
    // The size is known with the first picture, and changes when a phone is turned.
    const onSize = () => setPicture({ width: element.videoWidth, height: element.videoHeight })
    element.addEventListener('loadedmetadata', onSize)
    element.addEventListener('resize', onSize)

    // Counts the pictures as they are shown, where the browser tells.
    let meter = METER
    let waiting = null
    const onFrame = (now) => {
      const next = frameSeen(meter, now)
      if (next.rate !== meter.rate) setMeasured(next.rate)
      meter = next
      waiting = element.requestVideoFrameCallback(onFrame)
    }
    if (element.requestVideoFrameCallback) waiting = element.requestVideoFrameCallback(onFrame)

    return () => {
      element.removeEventListener('loadedmetadata', onSize)
      element.removeEventListener('resize', onSize)
      if (waiting !== null) element.cancelVideoFrameCallback(waiting)
      element.srcObject = null
    }
  }, [stream])

  function save() {
    const element = video.current
    const canvas = document.createElement('canvas')
    canvas.width = element.videoWidth
    canvas.height = element.videoHeight
    const context = canvas.getContext('2d')
    // The photo is what the page shows: mirrored when the picture is.
    if (mirrored) {
      context.translate(canvas.width, 0)
      context.scale(-1, 1)
    }
    context.drawImage(element, 0, 0)
    canvas.toBlob((blob) => downloadBlob(blob, 'webcam-photo.png'), 'image/png')
  }

  const [track] = stream.getTracks()
  const settings = track.getSettings()
  const reading = {
    // The picture as it arrives; what the camera says about itself until then.
    width: picture.width || settings.width,
    height: picture.height || settings.height,
    frameRate: settings.frameRate,
    measured,
    facing: settings.facingMode,
    label: track.label,
  }

  return (
    <>
      <video
        ref={video}
        className={classes.video}
        data-mirrored={mirrored || undefined}
        aria-label="Live picture from your camera"
        autoPlay
        playsInline
        muted
      />
      <Stats outputs={outputs} values={describe(reading)} />
      <Group>
        <Button variant="default" onClick={save} disabled={!picture.width}>
          Save a photo
        </Button>
      </Group>
    </>
  )
}

export default function WebcamTest() {
  const { stream, error, busy, devices, start, stop } = useMediaStream('camera')
  const [mirrored, setMirrored] = useState(true)
  const chosen = stream?.getTracks()[0].getSettings().deviceId

  return (
    <ToolFrame>
      <Text size="sm">
        Switch your camera on to see its picture and what it delivers. The picture stays on this
        page: nothing is recorded, saved or sent anywhere.
      </Text>
      <Group align="flex-end">
        {stream ? (
          <Button onClick={stop}>Stop the camera</Button>
        ) : (
          <Button onClick={() => start()} loading={busy}>
            Start the camera
          </Button>
        )}
        {stream && devices.length > 1 && (
          <NativeSelect
            label="Camera"
            data={devices}
            value={chosen}
            onChange={(event) => start(event.currentTarget.value)}
          />
        )}
      </Group>
      <Checkbox
        label="Mirror the picture"
        checked={mirrored}
        onChange={(event) => setMirrored(event.currentTarget.checked)}
      />
      <ToolMessage error={error} />
      {stream && <Picture stream={stream} mirrored={mirrored} />}
    </ToolFrame>
  )
}
