# Formenter 1.2.0

**A cleaner page: the Enter button appears only when you need it.**

Formenter is an independent, open-source form filler for Firefox, inspired by InFormEnter+. You prepare texts in the options page, point at a field, click the blue Enter (↵) button, and choose the text you want to insert.

## What changed in 1.2.0

- **Hover-only marker:** the blue button stays hidden until you point at a text field, password field or textarea, or focus it.
- Only one marker is shown at a time. It stays visible while you move from the field to the button or while the menu is open.
- The marker glyph is now an **Enter (↵) symbol** instead of a downward arrow.
- Works together with the 1.1.0 site allowlist: markers appear only on allowed sites.
- No new permissions, no network changes, no telemetry.

## Install

- **Mozilla Add-ons:** https://addons.mozilla.org/firefox/addon/formenter/
- **This release:** `formenter-1.2.0.xpi` (Mozilla-signed).
- **Development:** use `formenter-1.2.0.zip` with `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on**.

Requires Firefox 140+. See the [README](https://github.com/cengizkemec/formenter#readme) for the full guide.

## Files

| File | Purpose |
| --- | --- |
| `formenter-1.2.0.xpi` | Mozilla-signed build for normal Firefox installation |
| `formenter-1.2.0.zip` | Unsigned development build for temporary loading |
| `formenter-1.2.0-source.zip` | Source snapshot of the `v1.2.0` tag |
| `SHA256SUMS.txt` | SHA-256 checksums |

## Notes

- Prepared texts are plain text; do not save secrets you would not want in your Firefox profile or Firefox Sync account.
- Full changelog: https://github.com/cengizkemec/formenter/blob/main/CHANGELOG.md
- Privacy policy: https://github.com/cengizkemec/formenter/blob/main/PRIVACY.md
