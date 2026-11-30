# Formenter 1.0.1

**Prepared texts, one click away — now much clearer.**

Formenter is an independent, open-source form filler for Firefox, inspired by InFormEnter+. You prepare texts in the options page, click the blue arrow next to any field, and choose the text you want to insert. The same list opens on every field; there is no automatic field mapping.

## What changed in 1.0.1

- Generic sample texts (greeting, signature, address, password, multi-field example) replace the previous name/email/phone samples.
- The profile editor now calls items **Prepared texts** in English and Turkish.
- The toolbar popup lists your prepared texts; click one to insert it into the last focused field.
- Clearer README screenshots and examples focused on the prepared-text workflow.
- No new permissions, no network changes, no telemetry.

## Install

- **Mozilla Add-ons:** https://addons.mozilla.org/firefox/addon/formenter/
- **This release:** `formenter-1.0.1.xpi` (Mozilla-signed) is added when the AMO review completes.
- **Temporary:** `formenter-1.0.1.zip` via `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on**.

Requires Firefox 140+. See the [README](https://github.com/cengizkemec/formenter#readme) for the full guide.

## Files

| File | Purpose |
| --- | --- |
| `formenter-1.0.1.xpi` | Mozilla-signed build — added after AMO approval |
| `formenter-1.0.1.zip` | Unsigned development build for temporary loading |
| `formenter-1.0.1-source.zip` | Source snapshot of the `v1.0.1` tag |
| `SHA256SUMS.txt` | SHA-256 checksums |

## Notes

- Prepared texts are plain text; do not save secrets you would not want in your Firefox profile or Firefox Sync account.
- Full changelog: https://github.com/cengizkemec/formenter/blob/main/CHANGELOG.md
- Privacy policy: https://github.com/cengizkemec/formenter/blob/main/PRIVACY.md
