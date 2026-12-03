# Formenter 1.1.0

**Your snippets, only where you want them.**

Formenter is an independent, open-source form filler for Firefox, inspired by InFormEnter+. You prepare texts in the options page, click the blue arrow next to a field, and choose the text you want to insert.

## What changed in 1.1.0

- **Site access control:** choose between all websites and an allowlist. Add hostnames, domains or Firefox match patterns such as `example.com`, `*.example.com` or `https://mail.example.com/*`.
- The allowlist is managed in **Options → Sites** and applies to open tabs immediately.
- The toolbar popup now explains when the current site is not enabled and disables insertion actions.
- The right-click menu only appears on sites allowed by the list.
- No new permissions, no network changes, no telemetry.

## Install

- **Mozilla Add-ons:** https://addons.mozilla.org/firefox/addon/formenter/
- **This release:** `formenter-1.1.0.xpi` (Mozilla-signed).
- **Temporary:** `formenter-1.1.0.zip` via `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on**.

Requires Firefox 140+. See the [README](https://github.com/cengizkemec/formenter#readme) for the full guide.

## Files

| File | Purpose |
| --- | --- |
| `formenter-1.1.0.xpi` | Mozilla-signed build for normal Firefox installation |
| `formenter-1.1.0.zip` | Unsigned development build for temporary loading |
| `formenter-1.1.0-source.zip` | Source snapshot of the `v1.1.0` tag |
| `SHA256SUMS.txt` | SHA-256 checksums |

## Notes

- Prepared texts are plain text; do not save secrets you would not want in your Firefox profile or Firefox Sync account.
- Full changelog: https://github.com/cengizkemec/formenter/blob/main/CHANGELOG.md
- Privacy policy: https://github.com/cengizkemec/formenter/blob/main/PRIVACY.md
