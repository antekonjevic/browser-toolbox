import { FormTool } from '#toolkit/FormTool.jsx'
import { OutputBox } from '#toolkit/parts.jsx'
import { SvgOutput } from '#toolkit/SvgOutput.jsx'
import * as tool from './tool.js'

// The sizes sites ask for: a browser tab, an iPhone home screen, an app manifest.
const PNG_SIZES = [32, 180, 512].map((size) => ({
  label: `PNG ${size} px`,
  width: size,
  height: size,
  suffix: `-${size}`,
}))

export default function LetterFaviconGenerator() {
  return (
    <FormTool tool={tool}>
      {(result) => (
        <>
          <SvgOutput
            svg={result?.svg}
            name="favicon"
            alt="The favicon"
            png={PNG_SIZES}
            width={96}
          />
          <OutputBox
            label="Tag for the page's head, with the icon inside it"
            value={result?.link ?? ''}
          />
        </>
      )}
    </FormTool>
  )
}
