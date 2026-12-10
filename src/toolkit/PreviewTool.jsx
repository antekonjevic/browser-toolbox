import { Paper, Stack, Text } from '@mantine/core'
import { FormTool } from './FormTool.jsx'
import { OutputBox } from './parts.jsx'
import { Stats } from './StatsTool.jsx'

// What every preview starts from: the markup in the middle of a light page.
// A tool that lays out its page another way sets `place-items: normal` too:
// the centering holds for blocks as well as for a grid.
const STAGE =
  'html, body { height: 100%; margin: 0; } ' +
  'body { display: grid; place-items: center; box-sizing: border-box; padding: 16px; ' +
  'background: #f1f3f5; color: #212529; font: 16px/1.5 system-ui, sans-serif; }'

// Nothing in a style sheet may end the element it is written in.
const inStyle = (css) => css.replaceAll('</', '<\\/')

/**
 * The page a preview is drawn in. `text` is the style sheet on show, `html`
 * the markup it styles, and `stage` what the page around them needs, such as
 * a background.
 */
export function previewPage({ text, html, stage = '' }) {
  return (
    `<!doctype html><html lang="en"><head><style>${STAGE} ${inStyle(stage)}</style>` +
    `<style>${inStyle(text)}</style></head><body>${html}</body></html>`
  )
}

/**
 * A page of its own that shows what a tool has made. It is a frame that can
 * run nothing, and the site's rules keep it from loading anything.
 */
export function Preview({ page, height = 240 }) {
  return (
    <Stack gap="xs">
      <Text size="sm" fw={500}>
        Preview
      </Text>
      <Paper withBorder style={{ overflow: 'hidden', background: '#f1f3f5' }}>
        {page ? (
          <iframe
            title="Preview"
            sandbox=""
            srcDoc={page}
            data-output="preview"
            style={{ display: 'block', width: '100%', height, border: 0 }}
          />
        ) : (
          <Text size="sm" c="#495057" p="md" style={{ minHeight: height }}>
            The preview appears here.
          </Text>
        )}
      </Paper>
    </Stack>
  )
}

/**
 * A form that writes CSS and shows what it does. The tool exports `fields`,
 * `outputLabel` and `preview` ({ height?, htmlLabel? }), and its `build`
 * returns { text, html, stage? }: the style sheet to copy, and the rest of the
 * page that shows it. With `htmlLabel` the markup is shown to copy as well; with
 * `outputs`, the result's numbers are shown above the preview. `fieldTypes`
 * are the tool's own field types, as in FormTool.
 */
export function PreviewTool({ tool, fieldTypes }) {
  const { height, htmlLabel } = tool.preview
  return (
    <FormTool tool={tool} fieldTypes={fieldTypes}>
      {(result) => (
        <>
          {tool.outputs && <Stats outputs={tool.outputs} values={result} />}
          <Preview page={result && previewPage(result)} height={height} />
          {htmlLabel && (
            <OutputBox
              label={htmlLabel}
              value={result?.html ?? ''}
              minRows={2}
              copyName={htmlLabel}
            />
          )}
          <OutputBox
            label={tool.outputLabel}
            value={result?.text ?? ''}
            copyName={tool.outputLabel}
          />
        </>
      )}
    </FormTool>
  )
}
