# Changelog

All notable changes to Formenter are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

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
