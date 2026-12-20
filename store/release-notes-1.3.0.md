# Formenter 1.3.0

**Type a few letters, pick the rest: inline suggestions are here.**

Formenter is an independent, open-source form filler for Firefox, inspired by InFormEnter+. You prepare texts in the options page, point at a field, click the blue Enter (↵) button, and choose the text you want to insert.

## What changed in 1.3.0

- **Inline suggestions while typing:** start typing in a text field or textarea and Formenter shows matching prepared texts below the field. The typed prefix is dimmed and the rest is highlighted, so typing `CEN` suggests `CENGİZ KEMEÇ`.
- `Tab` or `Enter` completes the suggestion, `↑` / `↓` moves between suggestions, and `Esc` closes the list. You can also click a suggestion directly.
- Matching ignores case and Turkish accents (`CEN`, `cen`, `CİN` all find `CENGİZ KEMEÇ`), and only the typed word is replaced when completing inside a sentence.
- **Most-used texts come first:** Formenter counts each insertion from the marker menu, toolbar popup, keyboard shortcuts and inline completion. The most frequently used matches appear at the top of the suggestion list, with a small usage badge.
- Usage counts are stored per profile, sync with Firefox Sync when enabled, and are included in JSON exports.
- New **Inline suggestions** switch in Options (on by default).
- Dynamic items (passwords, clipboard, `$OldText$`, `$RandomText$`) and multi-field `~~` items stay in the marker menu and are not offered as inline completions.
- No new permissions, no network changes, no telemetry.

## Install

- **Mozilla Add-ons:** https://addons.mozilla.org/firefox/addon/formenter/
- **This release:** `formenter-1.3.0.xpi` (Mozilla-signed).
- **Development:** use `formenter-1.3.0.zip` with `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on**.

Requires Firefox 140+. See the [README](https://github.com/cengizkemec/formenter#readme) for the full guide.

## Files

| File | Purpose |
| --- | --- |
| `formenter-1.3.0.xpi` | Mozilla-signed build for normal Firefox installation |
| `formenter-1.3.0.zip` | Unsigned development build for temporary loading |
| `formenter-1.3.0-source.zip` | Source snapshot of the `v1.3.0` tag |
| `SHA256SUMS.txt` | SHA-256 checksums |

## Notes

- Prepared texts are plain text; do not save secrets you would not want in your Firefox profile or Firefox Sync account.
- Full changelog: https://github.com/cengizkemec/formenter/blob/main/CHANGELOG.md
- Privacy policy: https://github.com/cengizkemec/formenter/blob/main/PRIVACY.md
