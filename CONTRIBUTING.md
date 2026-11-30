# Contributing to Formenter

Thanks for taking the time to improve Formenter.

## Before you start

- Search [existing issues](https://github.com/cengizkemec/formenter/issues) and pull requests.
- For a large feature, open an issue first so we can agree on the approach.
- Security problems should go through GitHub's private vulnerability reporting, not a public issue. See [SECURITY.md](SECURITY.md).

## Development setup

Requirements: Node.js 20+, Firefox 140+ and npm.

```bash
git clone https://github.com/cengizkemec/formenter.git
cd formenter
npm install
npm test
npm run lint
```

Load the extension temporarily with `npm run start`, or through `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → `manifest.json`.

## Code style

- Vanilla JavaScript, no framework and no build step.
- Keep content-script code compatible with Firefox 140+.
- Use `textContent` and DOM APIs for user data. Do not concatenate profile data into `innerHTML`.
- Keep the menu inside the existing shadow root and the existing CSS classes.
- All user-facing strings belong in `shared/i18n.js` for both `en` and `tr`; the unit tests enforce key and placeholder parity.
- Manifest-facing strings live in `_locales/en/messages.json` and `_locales/tr/messages.json`.
- Do not add network requests, telemetry, analytics, remote fonts or remote scripts.
- Update `README.md`, `README.tr.md` and `CHANGELOG.md` when behaviour changes.

## Tests

```bash
npm test                                  # unit + manifest + asset tests
npm run lint                              # must be clean
node tests/e2e.mjs                        # real Firefox, after a build
npm run test:production                   # production ZIP, closed shadow root
```

Build before the E2E test:

```bash
node node_modules/web-ext/bin/web-ext.js build
node tests/e2e.mjs
```

The E2E test writes screenshots to `docs/`. If you change the UI, review the updated screenshots before committing them.

## Translations

1. Add every key to both dictionaries in `shared/i18n.js` (English and Turkish currently ship).
2. Add the manifest strings to `_locales/<lang>/messages.json`.
3. Run `npm test`; it checks key and placeholder consistency.
4. For a new language, also update the language selector in `options/options.html` and the language resolution in `shared/i18n.js`.

## Pull requests

- Keep changes focused and describe the user-visible result.
- Include tests when the change affects parsing, passwords, storage or insertion behaviour.
- Make sure `npm test` and `npm run lint` pass.
- By contributing, you agree that your contribution is licensed under the project's MIT license.
