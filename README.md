# Toolbox

Hundreds of small single-purpose tools (encoders, formatters, generators, calculators and more) that run entirely in your browser.

- **Private by design.** Nothing you type, paste or drop into a tool leaves your device. A Content Security Policy on every page blocks requests to other sites, and the test suite fails if a page makes one. The site is hosted on our own server, which, like any web host, sees your IP address and the pages you load.
- **Works offline** if you switch it on: the switch at the bottom of every page downloads the whole site (about 4 MB) to your device. Until then nothing is stored.
- **No accounts, no tracking, no analytics.** MIT licensed.

**Status:** live at [toolbox.konjevicante.com](https://toolbox.konjevicante.com). The tool list, with a status for each tool (`done`, `planned`, `parked` or `dropped`), is in [tools.csv](tools.csv).

## Development

Requires Node.js 26, the version in [.node-version](.node-version).

```sh
npm install
npm run dev            # dev server
npm run build          # static site in dist/client
npm run preview        # serve dist/client the way GitHub Pages does
npm run lint           # ESLint
npm run format         # Prettier
npm test               # unit and component tests (Vitest)
npm run test:coverage  # the same, with the coverage minimum
npm run test:e2e       # build, then browser tests (Playwright)
```

Before the first `npm run test:e2e`, install the test browser with `npx playwright install chromium`.

Every push is tested on GitHub. To run the same checks on your machine before each push (about 15 minutes), switch on the hook in [.githooks/pre-push](.githooks/pre-push) once with `git config core.hooksPath .githooks`. `git push --no-verify` skips it, and `git config --unset core.hooksPath` switches it off again.

## License

[MIT](LICENSE). The notices of the data the site includes are in [THIRD-PARTY.md](THIRD-PARTY.md); the build collects them, with the licenses of the packages in its code, into `licenses.txt`, which the footer links to.
