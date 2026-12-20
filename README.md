# Formenter

**Advanced, open-source form filler for Firefox — inspired by InFormEnter+.**

[![CI](https://github.com/cengizkemec/formenter/actions/workflows/ci.yml/badge.svg)](https://github.com/cengizkemec/formenter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Firefox 140+](https://img.shields.io/badge/Firefox-140%2B-ff7139?logo=firefoxbrowser&logoColor=white)](https://www.mozilla.org/firefox/)
[![Mozilla Add-ons](https://img.shields.io/badge/Mozilla%20Add--ons-download-ff7139?logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/firefox/addon/formenter/)

[Türkçe](README.tr.md) · [Download](https://github.com/cengizkemec/formenter/releases/latest) · [Report a bug](https://github.com/cengizkemec/formenter/issues)

<img src="docs/menu.png" alt="Formenter prepared-text menu open next to a demo reply form" width="900">

Formenter shows a small blue Enter (↵) button when you point at an editable text field on the sites you choose. Click it, choose one of the texts you prepared in advance, and it is inserted into the field. There is no field mapping and no automatic form guessing: the same prepared-text menu opens on every field, so a reply, signature, address or any other snippet can go wherever you need it. No typing, no switching tabs, and no account to create.

It is a clean-room, MIT-licensed implementation inspired by the classic **InFormEnter+** workflow. It does not contain code, icons, or other assets from the original extension, and it is not affiliated with or endorsed by its author.

## Highlights

- **One-click snippets** — a marker appears when you hover a text input, password input or textarea, including fields inside iframes.
- **Inline suggestions** — start typing in a field and Formenter suggests matching prepared texts. Type `CEN` to complete `CENGİZ KEMEÇ` with `Tab` or `Enter`; `↑`/`↓` picks another match and `Esc` closes the list. The most frequently used texts are ranked first.
- **Hover-only marker** — the button stays hidden until you hover a field or focus it; only one marker is shown at a time.
- **Site access control** — use Formenter everywhere, or restrict it to the hostnames, domains or page patterns you list.
- **Profiles** — keep personal, work or project snippets in separate profiles; switch the active profile from the marker menu, toolbar popup or options page.
- **Firefox Sync** — optionally sync profiles between Firefox installations. No third-party server is involved.
- **Multi-field filling** — one item can fill several fields in order (`~~`), or fill the current field and every field below it with `Shift`-click.
- **Insert at cursor** — `Ctrl`-click inserts at the caret or replaces the current selection instead of replacing the whole field.
- **Built-in password generator** — generate passwords with length, character-set and “avoid similar characters” options. Use `$GeneratePassword$` inside a snippet or the password panel in the menu.
- **Useful macros** — repeat the last password, reuse the old field text, read the clipboard on demand, insert random text, and style menu items.
- **Turkish + English UI** — automatically follows Firefox's language, with a manual override in the options page.
- **Import / export** — move all profiles and settings with a readable JSON backup.
- **Fast, isolated UI** — the menu lives in a shadow root, so page CSS does not break it and the page cannot style it accidentally.
- **Privacy by design** — no telemetry, analytics, ads, remote code, or network requests. See [PRIVACY.md](PRIVACY.md).

<img src="docs/suggestions.png" alt="Formenter inline suggestion completing CENGİZ KEMEÇ from the typed prefix CEN in a form field" width="900">

## Install

### Mozilla Add-ons (recommended)

Install the signed, reviewed version from [addons.mozilla.org/firefox/addon/formenter](https://addons.mozilla.org/firefox/addon/formenter/). Firefox will keep it updated automatically.

### GitHub release

1. Open the [latest release](https://github.com/cengizkemec/formenter/releases/latest).
2. Download `formenter-1.3.0.xpi`.
3. Open the file in Firefox and confirm the installation.

The XPI attached to the release is the Mozilla-signed build, so it installs in standard Firefox. If a release contains only the unsigned ZIP (for example while a new version is in AMO review), use the temporary load method below.

### Development / temporary install

1. Clone this repository.
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Click **Load Temporary Add-on…** and select `manifest.json` from the repository.

The add-on disappears when Firefox restarts. This is the quickest way to test a development build.

## How to use

1. Hover or focus any text field. A blue Enter (↵) button appears at its right edge.
2. Click the button to open the menu.
3. Pick a saved item, or click **Add to profile** to save the current field value.

Right-click the button to move it to the left side of fields.

### Inline suggestions

Start typing in a text field, email field, search box or textarea. Formenter looks at the word before the caret (or the whole field text when it is the start of a snippet) and lists matching prepared texts from the active profile below the field:

- Type `CEN` and the list shows `CENGİZ KEMEÇ` with the typed part dimmed and the completion highlighted. Press `Tab` or `Enter` to complete it, `↑`/`↓` to choose another suggestion, or `Esc` to dismiss the list. You can also click a suggestion.
- Matching ignores case and Turkish accents (`CEN`, `cen` and `CİN` all match `CENGİZ KEMEÇ`). When completing inside a sentence, only the typed word is replaced, so `Sayın CEN` becomes `Sayın CENGİZ KEMEÇ`.
- Suggestions are ranked by how often you have inserted each text (from the marker menu, toolbar popup, `Ctrl+1…9` or inline completion); the most used matches come first and show a small usage badge.
- Dynamic items (password, clipboard, `$OldText$`, `$RandomText$` macros) and multi-field `~~` items are not offered inline; they stay in the marker menu.
- Turn inline suggestions off in **Options → Inline suggestions**. The list also closes when you leave the field, scroll, resize or disable the extension.

### Site access

By default Formenter works on every website. To limit it, open **Options → Sites**, choose **Only selected websites**, and add the sites you want. Accepted forms include:

- `example.com` — that exact host.
- `*.example.com` — the domain and all of its subdomains.
- `https://mail.example.com/*` — HTTPS only, with a path pattern.
- `https://example.com/inbox/*` — a specific path and everything below it.

Changes apply to open tabs immediately. If the toolbar popup says the current site is not enabled, add it in the options page first.

### Menu actions

| Action | Result |
| --- | --- |
| Click an item | Replace the current field. If the item contains `~~`, fill the following fields in order. |
| `Shift` + click | Fill the current field and every field below it in the same form. |
| `Ctrl` + click | Insert at the cursor / replace the selection instead of replacing the whole field. |
| **Add to profile** | Open a small editor prefilled with the current field value. |
| `Ctrl` + **Add to profile** | Add the current value directly to the top of the active profile. |
| **Generate password** | Open the password panel with copy / regenerate / use actions. |
| **Options…** | Open the full profile editor. |
| **Enabled** | Turn field markers on or off globally. |

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+0` or `Ctrl+Shift+0` | Open the marker menu for the focused field (when a text field is focused). |
| `Ctrl+1` … `Ctrl+9` | Insert the 1st … 9th item from the active profile. |
| `Alt+Shift+I` | Open the menu for the focused field (customizable in `about:addons` → Manage Extension → Shortcuts). |
| `Alt+Shift+S` | Save the focused field to the active profile (also customizable). |

Formenter only intercepts `Ctrl+0` / `Ctrl+1…9` when a text field is focused, so normal browser shortcuts keep working elsewhere.

### Context menu

Right-click a text field and open **Formenter** to:

- open the item menu,
- add the field to the active profile,
- insert a generated password,
- open the options.

## Snippet syntax

Each line in a profile becomes one menu item. Everything is plain text and saved as you type.

| Syntax | Meaning | Example |
| --- | --- | --- |
| `##` | Separates the inserted text from the menu label. | `1234##My secret code` shows “My secret code” and inserts `1234`. |
| `@@` | Inserts a line break in a textarea. | `Line 1@@Line 2` |
| `---` | Adds a separator line to the menu. | `---` |
| `~~` | Separates values for sequential fields. | `First prepared text~~Second prepared text` |

### Macros

Macros are resolved when an item is inserted. They can be combined.

| Macro | Description |
| --- | --- |
| `$GeneratePassword$` | Generate a password using the defaults from the options page. |
| `$GeneratePassword,16$` | 16 characters using the enabled character types. |
| `$GeneratePassword,U5,L4,N3$` | Exactly 5 uppercase, 4 lowercase and 3 digit characters. |
| `$GeneratePassword,U,L,N,S,X,C$` | Uppercase, lowercase, digits and symbols; `X` avoids `O 0 I l 1`; `C` copies the result to the clipboard. |
| `$GeneratePassword,S9!?%*(+=CommaDollar$` | 9 symbols from the custom set `!?%*(+=,$` (`Comma` = `,`, `Dollar` = `$`). |
| `$LastPassword$` | Repeats the last password generated in this browser session. |
| `$OldText$` | Includes the field's current text, e.g. `Hello, $OldText$`. |
| `$ClipboardText$` | Inserts the clipboard text. Access is requested only when this macro is used. |
| `$RandomText,Sincerely,Best regards,Yours faithfully$` | Inserts one random variant. |
| `$Big$`, `$Bold$`, `$Red$`, `$Green$`, `$Blue$` | Style the menu item only; the macro is not inserted. |

Example profile:

```text
Hello! How can I help you?
Best regards,
My address: 123 Example Street
---
$GeneratePassword,16$##Generate password
First prepared text~~Second prepared text
```

You can give a line a short menu name with `##` (for example `Hello! How can I help you?##Greeting`) or let the text itself appear in the menu.

## Profiles and storage

- Up to **64 profiles**, **500 items per profile**, and **2,000 characters per line**.
- Profiles are stored in Firefox's local extension storage by default.
- When **Firefox Sync** is enabled, Formenter stores each profile under a separate sync key (so one profile can use up to ~7.8 KB and all profiles up to the 100 KB Sync quota). Enabling Sync merges local and synced profiles; newer edits win on ID conflicts. Per-profile usage counts (how often each snippet was inserted) are stored in the profile and sync with it.
- **Export profiles** writes a JSON file with profiles, the active profile and settings. **Import profiles** can merge or replace them.
- **Reset all data** deletes local profiles, clears Formenter's Firefox Sync data and restores the sample profile.
- Saved snippets are plain text. Do not store secrets you would not want in your Firefox profile or Firefox Sync account.

### Deleting data

Use **Reset all data** in the options page, or remove the extension. If Sync is enabled, reset also clears Formenter's sync storage.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| Access your data for all websites (`<all_urls>`) | Firefox injects the content script into pages so it can check whether the current site is allowed and, when it is, place markers next to text fields. On an allowed site it also evaluates the text you type locally to show matching prepared texts while inline suggestions are enabled. On sites outside your allowlist it exits without reading fields. Nothing is sent anywhere. |
| `storage` | Stores profiles, settings and optional Firefox Sync data. |
| `contextMenus` | Adds the right-click **Formenter** menu. |
| `activeTab` | Lets the toolbar popup open the menu on the current tab. |
| `clipboardRead` / `clipboardWrite` | Used only when a snippet uses `$ClipboardText$`, when copying a generated password, or when `$GeneratePassword,…,C$` asks for a copy. |

Formenter declares **no data collection** (`data_collection_permissions: ["none"]`) and has no host of its own.

## Compatibility

- Firefox **140+** on desktop. The extension is tested against current Firefox with WebDriver in a real browser.
- Firefox for Android declares a minimum of 142 in the manifest, but the UI is designed for desktop and is not part of the automated test matrix.
- Manifest V3, event-page background script, no build step, no remote code.

## Development

Requirements: Node.js 20+, Firefox 140+, npm.

```bash
git clone https://github.com/cengizkemec/formenter.git
cd formenter
npm install

npm test          # unit + manifest tests
npm run lint      # web-ext lint (0 errors / 0 warnings expected)
npm run build     # unsigned ZIP in web-ext-artifacts/
npm run start     # run in a temporary Firefox profile
```

The repository is plain Vanilla JS — no bundler, transpiler or generated code is required at runtime.

### End-to-end test

The E2E test launches a real Firefox, installs the built ZIP temporarily and verifies the marker menu, inline suggestions (prefix completion, Turkish matching, frequency ranking, navigation), single/multi-field filling, Shift/Ctrl behaviour, password macro, adding values to a profile, options autosave, language switching, Sync toggling and the popup. It also produces the screenshots in `docs/`. For DOM automation only, the test zip is patched to use an open shadow root; the production build uses a closed root.

```bash
node node_modules/web-ext/bin/web-ext.js build
node tests/e2e.mjs
npm run test:production   # closed shadow root + Ctrl+1 in the real production ZIP
```

It expects Firefox at `C:\Program Files\Mozilla Firefox\firefox.exe` on Windows and uses Selenium Manager to obtain geckodriver. Adjust `firefoxBinary` in the test files for other systems.

### Signing a release

Mozilla signing uses the AMO API key and secret. Keep them in environment variables; never commit them.

```powershell
$env:WEB_EXT_API_KEY = "user:12345678:123"
$env:WEB_EXT_API_SECRET = "…"
npm run sign:listed      # submit an update to the public AMO listing
npm run sign:unlisted    # self-distribution XPI (not the AMO listing)
```

The signed XPI is written to `web-ext-artifacts/`. Version numbers must match `manifest.json`; AMO rejects a version that already exists.

### Project layout

```text
manifest.json          Firefox MV3 manifest and commands
background.js          storage, Firefox Sync, context menus, browser commands
content.js             field markers, inline suggestions, menu UI, insertion logic
content-style.js       shadow-root CSS
shared/core.js         profile model, line parser, macros, password generator
shared/i18n.js         Turkish + English UI strings
options/               full profile editor and settings
popup/                 toolbar popup
_locales/              manifest localization (en, tr)
icons/                 original Formenter icons (generated by scripts/make-icons.js)
tests/                 unit tests + real-Firefox E2E test
store/                 AMO listing metadata (not shipped in the extension)
```

Version numbers live in `manifest.json` and `package.json`; `shared/core.js` reads the version from the manifest at runtime.

## Contributing

Bug reports, translations and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR. For security issues, please use GitHub's private vulnerability reporting instead of a public issue.

## License

[MIT](LICENSE) © 2026 cengizkemec.

## Disclaimer

Formenter is an independent project. **InFormEnter+** is the name of a separate extension by Mykola Onyshchuk. This project is not affiliated with, sponsored by, or endorsed by that author. Original code and assets are not used; the name is referenced only to describe the workflow that inspired this implementation.
