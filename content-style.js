/*
 * Formenter — styles injected inside the content-script shadow root.
 * Kept in a JS file so page CSP cannot block the extension stylesheet.
 */
(function (global) {
  'use strict';

  const IFE = (global.IFE = global.IFE || {});

  IFE.CONTENT_CSS = `
:host { all: initial; }
*, *::before, *::after { box-sizing: border-box; }
button, input, select, textarea { font: inherit; }

.ife-layer {
  position: fixed;
  inset: 0;
  z-index: 2147483646;
  pointer-events: none;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  font-size: 13px;
  line-height: 1.45;
  color: #16243f;
  color-scheme: light;
}

.ife-marker {
  position: fixed;
  top: 0;
  left: 0;
  width: 18px;
  height: 18px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  pointer-events: none;
  cursor: pointer;
  opacity: 0;
  visibility: hidden;
  transition: opacity 120ms ease, visibility 120ms ease;
  will-change: transform;
}
.ife-marker.is-visible {
  pointer-events: auto;
  opacity: 0.9;
  visibility: visible;
}
.ife-marker.is-visible:hover,
.ife-marker.is-visible:focus-visible { opacity: 1; outline: none; }
.ife-marker-inner {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 4px;
  transition: transform 120ms ease;
  filter: drop-shadow(0 1px 2px rgba(12, 38, 90, 0.35));
}
.ife-marker.is-visible:hover .ife-marker-inner { transform: scale(1.12); }
.ife-marker svg { display: block; width: 100%; height: 100%; border-radius: 4px; }
.ife-marker.is-visible.is-left { opacity: 0.94; }

.ife-menu {
  position: fixed;
  top: 0;
  left: 0;
  outline: none;
  width: 330px;
  max-width: calc(100vw - 16px);
  max-height: min(520px, calc(100vh - 16px));
  display: flex;
  flex-direction: column;
  pointer-events: auto;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid rgba(35, 66, 120, 0.18);
  border-radius: 12px;
  box-shadow:
    0 24px 60px rgba(12, 34, 74, 0.26),
    0 3px 10px rgba(12, 34, 74, 0.14);
  animation: ife-pop 120ms ease-out;
}

@keyframes ife-pop {
  from { opacity: 0; transform: translateY(-3px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .ife-menu, .ife-suggest { animation: none; }
  .ife-marker, .ife-marker-inner { transition: none; }
}

.ife-suggest {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  pointer-events: auto;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid rgba(35, 66, 120, 0.18);
  border-radius: 10px;
  box-shadow:
    0 18px 44px rgba(12, 34, 74, 0.22),
    0 2px 8px rgba(12, 34, 74, 0.12);
  animation: ife-pop 100ms ease-out;
}
.ife-suggest-list {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  max-height: 216px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
}
.ife-suggest-list::-webkit-scrollbar { width: 10px; }
.ife-suggest-list::-webkit-scrollbar-thumb { background: #c9d6e9; border: 3px solid #ffffff; border-radius: 8px; }
.ife-suggest-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  padding: 7px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #16243f;
  text-align: left;
  cursor: pointer;
  font-size: 13px;
  line-height: 1.4;
}
.ife-suggest-item.is-active { background: #eaf2ff; }
.ife-suggest-item:active { background: #dceaff; }
.ife-suggest-label {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.ife-suggest-typed { color: #8a97ad; font-weight: 500; }
.ife-suggest-rest { color: #16243f; font-weight: 650; }
.ife-suggest-meta {
  flex: 0 0 auto;
  margin-top: 1px;
  padding: 1px 6px;
  border-radius: 999px;
  background: #edf2fa;
  color: #5e7090;
  font-size: 10.5px;
  font-weight: 650;
  white-space: nowrap;
}
.ife-suggest-meta:empty { display: none; }
.ife-suggest-hint {
  padding: 4px 9px 5px;
  border-top: 1px solid #e8eef7;
  background: #f7faff;
  color: #7484a0;
  font-size: 10px;
  line-height: 1.3;
}

.ife-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 11px;
  color: #ffffff;
  background: linear-gradient(135deg, #3b8cf7 0%, #1f65d6 100%);
}
.ife-logo { display: block; width: 22px; height: 22px; flex: 0 0 auto; border-radius: 5px; }
.ife-brand {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 650;
  letter-spacing: 0.2px;
}
.ife-close {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  cursor: pointer;
  font-size: 17px;
  line-height: 1;
  padding: 0;
}
.ife-close:hover { background: rgba(255, 255, 255, 0.28); }
.ife-close:focus-visible { outline: 2px solid #ffffff; outline-offset: 1px; }

.ife-profilebar {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 11px;
  border-bottom: 1px solid #e4ebf6;
  background: #f7faff;
}
.ife-profilebar label {
  flex: 0 0 auto;
  font-size: 11px;
  font-weight: 650;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #5b6d8b;
}
.ife-profilebar select {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 6px;
  border: 1px solid #cfdbed;
  border-radius: 6px;
  background: #ffffff;
  color: #16243f;
  cursor: pointer;
}
.ife-profilebar select:focus-visible { outline: 2px solid #2f7cf6; outline-offset: 1px; }

.ife-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 5px;
}
.ife-body::-webkit-scrollbar { width: 10px; }
.ife-body::-webkit-scrollbar-thumb { background: #c9d6e9; border: 3px solid #ffffff; border-radius: 8px; }

.ife-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  padding: 8px 9px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.ife-item:hover,
.ife-item:focus-visible { background: #eaf2ff; outline: none; }
.ife-item:active { background: #dceaff; }
.ife-item-label {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.ife-item-meta {
  flex: 0 0 auto;
  margin-top: 1px;
  padding: 1px 6px;
  border-radius: 999px;
  background: #edf2fa;
  color: #5e7090;
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}
.ife-item.big .ife-item-label { font-size: 15px; }
.ife-item.bold .ife-item-label { font-weight: 700; }
.ife-item.red .ife-item-label { color: #c62828; }
.ife-item.green .ife-item-label { color: #1b7a3d; }
.ife-item.blue .ife-item-label { color: #1761c9; }

.ife-separator {
  height: 1px;
  margin: 5px 9px;
  background: #e4ebf6;
}

.ife-empty {
  padding: 20px 16px 18px;
  text-align: center;
  color: #64748b;
}
.ife-empty strong {
  display: block;
  margin-bottom: 4px;
  color: #334155;
  font-size: 13px;
}
.ife-loading { padding: 22px 16px; text-align: center; color: #64748b; }

.ife-quick {
  display: flex;
  gap: 4px;
  padding: 5px 6px 6px;
  border-top: 1px solid #e8eef7;
}
.ife-action {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  padding: 7px 8px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #24508f;
  text-align: left;
  cursor: pointer;
}
.ife-action:hover,
.ife-action:focus-visible { background: #eef5ff; outline: none; }
.ife-action svg { flex: 0 0 auto; opacity: 0.9; }

.ife-panel {
  padding: 10px 11px 12px;
  border-top: 1px solid #e4ebf6;
  background: #f8fbff;
}
.ife-panel-title {
  margin: 0 0 7px;
  font-size: 12px;
  font-weight: 700;
  color: #334155;
}
.ife-panel textarea {
  display: block;
  width: 100%;
  min-height: 66px;
  max-height: 160px;
  resize: vertical;
  padding: 7px 8px;
  border: 1px solid #cfdbed;
  border-radius: 7px;
  background: #ffffff;
  color: #16243f;
  line-height: 1.4;
}
.ife-panel textarea:focus-visible,
.ife-panel input:focus-visible { outline: 2px solid #2f7cf6; outline-offset: 1px; }
.ife-syntax {
  margin: 5px 0 0;
  color: #6b7c96;
  font-size: 10.5px;
}
.ife-row { display: flex; align-items: center; gap: 6px; margin-top: 7px; }
.ife-row .ife-grow { flex: 1; min-width: 0; }

.ife-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 29px;
  padding: 4px 11px;
  border: 1px solid #c7d5ea;
  border-radius: 7px;
  background: #ffffff;
  color: #24436f;
  font-weight: 600;
  cursor: pointer;
}
.ife-btn:hover { background: #f1f6ff; }
.ife-btn:focus-visible { outline: 2px solid #2f7cf6; outline-offset: 1px; }
.ife-btn.primary {
  border-color: #2366d1;
  background: #2f7cf6;
  color: #ffffff;
}
.ife-btn.primary:hover { background: #2368d8; }
.ife-btn:disabled { opacity: 0.55; cursor: default; }

.ife-password-input {
  flex: 1;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border: 1px solid #cfdbed;
  border-radius: 7px;
  background: #ffffff;
  color: #16243f;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 12.5px;
}

.ife-footer {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 6px 9px 7px;
  border-top: 1px solid #e4ebf6;
  background: #f7faff;
}
.ife-hint {
  flex: 1 1 100%;
  color: #7484a0;
  font-size: 10.5px;
  line-height: 1.3;
}
.ife-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 5px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #3a5d92;
  cursor: pointer;
  font-size: 11px;
  font-weight: 600;
}
.ife-link:hover { background: #eaf2ff; }
.ife-link:focus-visible { outline: 2px solid #2f7cf6; outline-offset: 0; }
.ife-check {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #475b7c;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}
.ife-check input { width: 13px; height: 13px; margin: 0; accent-color: #2f7cf6; }
.ife-spacer { flex: 1; }

.ife-toast {
  position: fixed;
  left: 50%;
  bottom: 22px;
  z-index: 2147483647;
  max-width: min(360px, calc(100vw - 24px));
  padding: 8px 14px;
  border-radius: 8px;
  background: #17243a;
  color: #ffffff;
  box-shadow: 0 8px 26px rgba(9, 24, 52, 0.33);
  font-size: 12.5px;
  line-height: 1.35;
  pointer-events: none;
  opacity: 0;
  transform: translate(-50%, 6px);
  transition: opacity 160ms ease, transform 160ms ease;
}
.ife-toast.show { opacity: 1; transform: translate(-50%, 0); }

@media (prefers-color-scheme: dark) {
  .ife-layer { color: #e7eefb; color-scheme: dark; }
  .ife-menu { background: #1b2433; border-color: #33445f; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5); }
  .ife-profilebar { background: #202b3d; border-color: #33445f; }
  .ife-profilebar label { color: #93a4bf; }
  .ife-profilebar select { background: #17202e; color: #eef4ff; border-color: #3b4f6d; }
  .ife-body::-webkit-scrollbar-thumb { background: #41536f; border-color: #1b2433; }
  .ife-item:hover, .ife-item:focus-visible { background: #263752; }
  .ife-item:active { background: #2d4263; }
  .ife-item-meta { background: #2a3a52; color: #a9b9d2; }
  .ife-separator { background: #33445f; }
  .ife-empty { color: #9aabc4; }
  .ife-empty strong { color: #dbe6f7; }
  .ife-loading { color: #9aabc4; }
  .ife-quick { border-color: #33445f; }
  .ife-action { color: #9dc2ff; }
  .ife-action:hover, .ife-action:focus-visible { background: #263752; }
  .ife-panel { background: #202b3d; border-color: #33445f; }
  .ife-panel-title { color: #dbe6f7; }
  .ife-panel textarea, .ife-password-input { background: #151e2b; color: #eef4ff; border-color: #3b4f6d; }
  .ife-syntax { color: #97a8c1; }
  .ife-btn { background: #243147; border-color: #40536f; color: #dce8fa; }
  .ife-btn:hover { background: #2b3a53; }
  .ife-btn.primary { background: #2f7cf6; border-color: #2f7cf6; color: #ffffff; }
  .ife-footer { background: #202b3d; border-color: #33445f; }
  .ife-hint { color: #93a4bf; }
  .ife-link { color: #9dc2ff; }
  .ife-link:hover { background: #263752; }
  .ife-check { color: #b8c7dd; }
  .ife-item.red .ife-item-label { color: #ff8a80; }
  .ife-item.green .ife-item-label { color: #71d99a; }
  .ife-item.blue .ife-item-label { color: #8fc0ff; }
  .ife-suggest { background: #1b2433; border-color: #33445f; box-shadow: 0 18px 44px rgba(0, 0, 0, 0.5); }
  .ife-suggest-list::-webkit-scrollbar-thumb { background: #41536f; border-color: #1b2433; }
  .ife-suggest-item { color: #e7eefb; }
  .ife-suggest-item.is-active { background: #263752; }
  .ife-suggest-item:active { background: #2d4263; }
  .ife-suggest-typed { color: #8fa1bd; }
  .ife-suggest-rest { color: #eef4ff; }
  .ife-suggest-meta { background: #2a3a52; color: #a9b9d2; }
  .ife-suggest-hint { background: #202b3d; border-color: #33445f; color: #93a4bf; }
}
`;

  if (typeof module !== 'undefined' && module.exports) module.exports = IFE;
})(typeof globalThis !== 'undefined' ? globalThis : this);
