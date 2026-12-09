import { Group, Paper, Stack, Text } from '@mantine/core'
import { FormTool } from '#toolkit/FormTool.jsx'
import { CopyFormatted, OutputBox } from '#toolkit/parts.jsx'
import * as tool from './tool.js'

// The preview is a page of its own that can run nothing and load nothing.
const previewPage = (html) =>
  `<!doctype html><html lang="en"><body style="margin: 16px; background: #ffffff;">${html}</body></html>`

function Signature({ result }) {
  return (
    <Stack gap="xs">
      <Text size="sm" fw={500}>
        Preview
      </Text>
      <Paper withBorder style={{ overflow: 'hidden', background: '#fff' }}>
        {result ? (
          <iframe
            title="Preview of the signature"
            sandbox=""
            srcDoc={previewPage(result.preview)}
            style={{ display: 'block', width: '100%', height: 150, border: 0 }}
          />
        ) : (
          <Text size="sm" c="#495057" p="md">
            Enter a name to see the signature.
          </Text>
        )}
      </Paper>
      {result?.hasImage && (
        <Text size="sm" c="dimmed">
          The grey box stands in for your image. This page loads nothing from other sites; your mail
          program loads the image when it shows the signature.
        </Text>
      )}
      <Group gap="xs">
        <CopyFormatted
          html={result?.html ?? ''}
          text={result?.text ?? ''}
          label="Copy the signature"
        />
      </Group>
    </Stack>
  )
}

export default function EmailSignatureGenerator() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <>
          <Signature result={result} />
          <OutputBox label="HTML of the signature" value={result?.html ?? ''} />
        </>
      )}
    </FormTool>
  )
}
