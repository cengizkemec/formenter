# Formenter 1.0.0

**Advanced, open-source form filler for Firefox — inspired by InFormEnter+.**

Formenter adds a small blue arrow to editable fields. Click it to insert a saved snippet, save the current value as a new item, or generate a password. Profiles keep personal, work and project snippets separate, and Firefox Sync can carry them between installations.

> This is an independent, MIT-licensed implementation. It is not affiliated with the author of InFormEnter+ and contains no original code or assets.

## Install

- **Mozilla Add-ons (recommended):** https://addons.mozilla.org/firefox/addon/formenter/
- **This release:** download `formenter-1.0.0.xpi` and open it in Firefox. The XPI is signed by Mozilla.
- **Development:** use `formenter-1.0.0.zip` with `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on**.

Requires Firefox **140+** on desktop. See the [README](https://github.com/cengizkemec/formenter#readme) for the full guide.

## Highlights

- Field markers on text inputs, password inputs and textareas, including iframes.
- Profiles with active-profile switching from the marker menu, popup and options page.
- Optional Firefox Sync with per-profile keys and local fallback.
- Multi-field filling with `~~`, `Shift`-click for fields below, `Ctrl`-click to insert at the cursor.
- Password generator with length, character sets and “avoid similar characters”.
- Macros: `$GeneratePassword$`, `$LastPassword$`, `$OldText$`, `$ClipboardText$`, `$RandomText$`, plus styling macros.
- Turkish and English interface, dark mode, import/export, context-menu actions and keyboard shortcuts.
- No telemetry, analytics, network requests or remote code.

## Changes

First public release. See [CHANGELOG.md](https://github.com/cengizkemec/formenter/blob/main/CHANGELOG.md) for the complete list.

## Files

| File | Purpose |
| --- | --- |
| `formenter-1.0.0.xpi` | Mozilla-signed build for normal Firefox installation |
| `formenter-1.0.0.zip` | Unsigned development build for temporary loading |
| `formenter-1.0.0-source.zip` | Source snapshot of the `v1.0.0` tag |
| `SHA256SUMS.txt` | SHA-256 checksums |

## Notes

- Profile snippets are plain text; do not save secrets you would not want in your Firefox profile or Firefox Sync account.
- The signed XPI is published by Mozilla Add-ons. If this release was created while a new version was still in AMO review, the signed asset is added as soon as approval completes.
- Bug reports and feature requests: https://github.com/cengizkemec/formenter/issues
- Privacy policy: https://github.com/cengizkemec/formenter/blob/main/PRIVACY.md
