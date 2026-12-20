# Changelog

All notable changes to Formenter are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [1.3.0] — 2026-12-20

### Added

- **Inline suggestions while typing:** start typing in a text field or textarea and Formenter lists matching prepared texts below the field. The typed prefix is dimmed and the completion is highlighted; press `Tab` or `Enter` to complete, use `↑` / `↓` to choose, or `Esc` to dismiss. Matching is case- and diacritic-insensitive with Turkish `İ`/`I`/`ı` support (`CEN` → `CENGİZ KEMEÇ`).
- **Usage-based ordering:** every inserted prepared text is counted (marker menu, popup, keyboard shortcuts and inline completion) and the most frequently used matches are listed first. Counts are stored per profile and travel with Firefox Sync and JSON exports.
- **Inline suggestions switch** in the options page, enabled by default.

### Changed

- Profile data schema is now version 3; existing profiles are migrated automatically.
- Version 1.3.0 supersedes 1.2.0 for the Mozilla Add-ons review.

## [1.2.0] — 2026-12-07

### Changed

- Field markers are now **hover-only**: the blue button stays hidden until you point at a field or focus it, so pages are not covered with arrows.
- Only one marker is shown at a time; it remains visible while you move from the field to the marker or while the menu is open.
- The marker glyph is now an **Enter (↵) symbol** instead of a downward arrow, matching the insertion action.
- Version 1.2.0 supersedes 1.1.0 for the Mozilla Add-ons review.

## [1.1.0] — 2026-12-03

### Added

- **Site access control:** choose between all websites or an allowlist of hostnames, domains and Firefox match patterns. Manage the list in the options page.
- The toolbar popup now tells you when the current site is not enabled, and the context menu only appears on allowed sites.

### Changed

- The content script exits immediately on sites outside the allowlist and activates automatically when the allowlist changes.
- Version 1.1.0 supersedes 1.0.1 for the Mozilla Add-ons review.

## [1.0.1] — 2026-11-30

### Changed

- Made the prepared-text workflow explicit: generic sample texts instead of name/email/phone labels.
- Renamed “Profile items” to “Prepared texts” in English and Turkish, and updated the options copy.
- Added a prepared-text list to the toolbar popup; a text can be inserted into the last focused field without opening the page menu.
- Refreshed the demo, screenshots and README examples around prepared texts.
- Version 1.0.1 supersedes 1.0.0 for the Mozilla Add-ons review.

## [1.0.0] — 2026-11-30

First public release.

### Added

- Blue marker next to text, password and textarea fields, including iframes.
- Shadow-DOM insertion menu with profile selector, item search-free list, quick add and password panel.
- Multiple profiles (up to 64) with active-profile switching from the marker menu, toolbar popup and options page.
- Firefox Sync support with per-profile sync keys, merge on enable and a local fallback.
- Line syntax: `##` labels, `@@` newlines, `---` separators and `~~` sequential multi-field filling.
- Modifier behaviour: `Shift` fills fields below, `Ctrl` inserts at the cursor.
- Password generator with length, character sets, custom symbols and “avoid similar characters”.
- Macros: `$GeneratePassword$`, `$LastPassword$`, `$OldText$`, `$ClipboardText$`, `$RandomText$` and menu styling macros.
- Turkish and English interface plus localized extension metadata.
- Import/export of all profiles and settings as JSON.
- Context-menu actions, `Ctrl+0` / `Ctrl+1…9` shortcuts and configurable browser commands.
- Dark-mode-aware UI, accessible controls and reduced-motion support.
- Detailed documentation, privacy policy and real-Firefox end-to-end tests.
