// Extra browser steps for the CSS minifier (run by tests/e2e/tools.spec.js):
// the browser's own CSS parser must read the minified sheet exactly as it
// reads the original.
const SHEET = `@charset "utf-8";
@import url("theme.css") screen and (min-width: 40em);
/* Layout */
:root { --gap : 8px; --font: "Helvetica Neue" , Arial , sans-serif; }
.grid > .cell ~ .cell + .cell , ul li:not( .a , .b )::before {
  margin : calc( var(--gap) * 2 + 1px ) auto !important ;
  background : url( data:image/png;base64,iVBORw0KGgo= ) no-repeat , linear-gradient( to right , red 0% , blue 100% ) ;
  content : "a ; b { c }" ;
  font : italic 12px / 1.5 var( --font ) ;
}
a[href^= "http" ]:hover , a[title~='x y'] { color : rgb( 0 0 0 / 50% ) }
@media screen and (min-width : 600px) , print and (orientation : landscape) {
  .grid { grid-template-columns : repeat( 2 , minmax( 0 , 1fr ) ) ; }
  @supports (display : grid) and (not (display : inline-grid)) { .x { display : grid } }
}
@font-face { font-family : "My Font" ; src : url(my-font.woff2) format( "woff2" ) ; }
@keyframes spin { from { transform : rotate( 0deg ) } 50.5% { opacity : .5 } to { transform : rotate( 360deg ) } }
.card { & > .title { color : red } &:hover .title { color : blue } }
`

export default async function cssMinifier({ page, expect, expectAccessible }) {
  await page.getByRole('textbox', { name: 'CSS', exact: true }).fill(SHEET)
  const output = page.getByRole('textbox', { name: 'Minified CSS', exact: true })
  await expect(output).toHaveValue(/^@charset "utf-8";@import url\("theme.css"\)/)
  const minified = await output.inputValue()
  expect(minified.length).toBeLessThan(SHEET.length * 0.9)

  const read = (text) =>
    page.evaluate((css) => {
      // A <style> in a detached document: the browser parses the sheet
      // there but loads nothing, not even the @import.
      const inert = document.implementation.createHTMLDocument('')
      const style = inert.createElement('style')
      style.textContent = css
      inert.head.append(style)
      return [...style.sheet.cssRules].map((rule) => rule.cssText)
    }, text)
  // Values with var() and @supports conditions keep their spacing as
  // written; spaces just inside parentheses and around a feature's colon
  // mean nothing there, so they are evened out before comparing.
  const even = (rules) =>
    rules.map((rule) =>
      rule
        .replace(/\(\s+/g, '(')
        .replace(/\s+\)/g, ')')
        .replace(/\(([\w-]+)\s*:\s*/g, '($1: '),
    )
  const original = even(await read(SHEET))
  // @charset never shows up as a rule; the other eight top-level rules do.
  expect(original).toHaveLength(8)
  expect(even(await read(minified))).toEqual(original)
  await expectAccessible(page)
}
