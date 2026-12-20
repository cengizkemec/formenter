/*
 * End-to-end smoke test in a real Firefox with the built extension.
 * Usage: node tests/e2e.mjs
 *
 * Requires a built package at web-ext-artifacts/formenter-<version>.zip
 * and a local Firefox installation. Selenium Manager fetches geckodriver.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { Builder, By, Key } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';

process.env.MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = '1';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const VERSION = manifest.version;
const zipPath = path.join(root, 'web-ext-artifacts', `formenter-${VERSION}.zip`);
const docsDir = path.join(root, 'docs');
const firefoxBinary = 'C:\\Program Files\\Mozilla Firefox\\firefox.exe';
const EXT_ID = 'formenter@cengizkemec.github.io';

if (!fs.existsSync(zipPath)) {
  console.error('Build the extension first: node node_modules/web-ext/bin/web-ext.js build');
  process.exit(1);
}
fs.mkdirSync(docsDir, { recursive: true });

const demoHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Formenter demo — Reply composer</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 28px;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #17243c;
    background:
      radial-gradient(900px 500px at 12% -10%, rgba(47,124,246,.20), transparent 60%),
      radial-gradient(700px 450px at 100% 110%, rgba(47,124,246,.12), transparent 60%),
      #eef3fb;
  }
  .shell { width: min(860px, 100%); display: grid; grid-template-columns: 250px 1fr; gap: 22px; align-items: stretch; }
  .aside {
    padding: 26px 22px; border-radius: 22px; color: #fff;
    background: linear-gradient(160deg, #3b8cf7, #1c5bc7);
    box-shadow: 0 20px 50px rgba(21, 61, 126, .22);
    display: flex; flex-direction: column; gap: 12px;
  }
  .aside .mark {
    width: 42px; height: 42px; border-radius: 11px; display: grid; place-items: center;
    background: rgba(255,255,255,.16); font-size: 23px; font-weight: 700;
  }
  .aside h2 { margin: 4px 0 0; font-size: 21px; line-height: 1.2; }
  .aside p { margin: 0; font-size: 13px; line-height: 1.55; opacity: .88; }
  .aside ul { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 8px; font-size: 12.5px; }
  .aside li::before { content: "✓"; margin-right: 7px; opacity: .8; }
  .card {
    background: #fff; border: 1px solid #dce5f2; border-radius: 22px;
    box-shadow: 0 22px 55px rgba(25, 55, 105, .10); padding: 28px 30px;
  }
  h1 { margin: 0 0 4px; font-size: 23px; letter-spacing: -.3px; }
  .sub { margin: 0 0 22px; color: #6a7a94; font-size: 13px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 16px; }
  label { display: block; font-size: 12px; font-weight: 650; color: #53657f; margin-bottom: 5px; }
  input, textarea {
    width: 100%; border: 1px solid #cfdbeb; border-radius: 9px; background: #f9fbff;
    padding: 10px 12px; font: inherit; font-size: 14px; color: #17243c;
  }
  input:focus, textarea:focus { outline: 3px solid rgba(47,124,246,.22); border-color: #2f7cf6; background: #fff; }
  textarea { min-height: 110px; resize: vertical; }
  .full { grid-column: 1 / -1; }
  .actions { display: flex; align-items: center; gap: 12px; margin-top: 20px; }
  button.submit {
    border: 0; border-radius: 10px; padding: 11px 18px; font-weight: 700; color: #fff;
    background: linear-gradient(135deg, #3b8cf7, #1f65d6); cursor: pointer;
    box-shadow: 0 8px 18px rgba(47,124,246,.28);
  }
  .note { color: #7b8aa3; font-size: 11.5px; }
  @media (max-width: 760px) { .shell { grid-template-columns: 1fr; } .aside { display: none; } .grid { grid-template-columns: 1fr; } }
</style>
</head>
<body>
  <div class="shell">
    <aside class="aside">
      <div class="mark">F</div>
      <h2>Formenter</h2>
      <p>Your prepared texts, one click away. Click the blue arrow, pick a text, done.</p>
      <ul>
        <li>Ready-made replies and signatures</li>
        <li>Profiles for personal and work</li>
        <li>Firefox Sync support</li>
        <li>Turkish + English UI</li>
      </ul>
    </aside>
    <main class="card">
      <h1>Reply composer</h1>
      <p class="sub">A normal web form. Formenter inserts your prepared texts wherever you click.</p>
      <form id="demoForm" autocomplete="off">
        <div class="grid">
          <div class="full">
            <label for="fullName">To</label>
            <input id="fullName" name="fullName" type="text" placeholder="recipient@example.com">
          </div>
          <div>
            <label for="email">Subject</label>
            <input id="email" name="email" type="text" placeholder="Re: your request">
          </div>
          <div>
            <label for="phone">Message</label>
            <input id="phone" name="phone" type="text" placeholder="Type a message…">
          </div>
          <div class="full">
            <label for="address">Internal note</label>
            <input id="address" name="address" type="text" placeholder="Optional internal note">
          </div>
          <div class="full">
            <label for="message">Additional text</label>
            <textarea id="message" name="message" placeholder="Another field for a ready-made text…"></textarea>
          </div>
        </div>
        <div class="actions">
          <button class="submit" type="submit">Send reply</button>
          <span class="note">Demo only — nothing is sent.</span>
        </div>
      </form>
    </main>
  </div>
</body>
</html>`;

const server = http.createServer((req, res) => {
  res.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store'
  });
  res.end(demoHtml);
});

let driver = null;
let baseUrl = '';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(predicate, timeout = 12000, message = 'Timed out') {
  const end = Date.now() + timeout;
  let lastError = null;
  while (Date.now() < end) {
    try {
      const result = await predicate();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await sleep(120);
  }
  throw new Error(message + (lastError ? ` (${lastError.message})` : ''));
}

async function shadow(script, ...args) {
  return driver.executeScript(
    `const root = document.querySelector('#formenter-overlay')?.shadowRoot;
     if (!root) return null;
     ${script}`,
    ...args
  );
}

async function markerCount() {
  return shadow('return root.querySelectorAll(".ife-marker").length;');
}

async function openMenuForMarker(index) {
  const opened = await shadow(
    `const markers = root.querySelectorAll('.ife-marker');
     if (!markers[${index}]) return false;
     markers[${index}].click();
     return true;`
  );
  assert.equal(opened, true, `marker ${index} should exist`);
  await waitFor(async () => {
    return shadow('return !!root.querySelector(".ife-menu .ife-item");');
  }, 12000, 'menu did not open');
}

async function itemLabels() {
  return shadow(
    'return Array.from(root.querySelectorAll(".ife-menu .ife-item-label")).map((node) => node.textContent);'
  );
}

async function clickMenuItem(label, modifiers = {}) {
  const clicked = await shadow(
    `const label = ${JSON.stringify(label)};
     const mods = ${JSON.stringify(modifiers)};
     const item = Array.from(root.querySelectorAll('.ife-menu .ife-item')).find((node) => {
       const text = node.querySelector('.ife-item-label')?.textContent || '';
       return text === label;
     });
     if (!item) return false;
     item.dispatchEvent(new MouseEvent('click', {
       bubbles: true, cancelable: true, view: window,
       ctrlKey: !!mods.ctrl, shiftKey: !!mods.shift, metaKey: !!mods.meta
     }));
     return true;`
  );
  assert.equal(clicked, true, `menu item ${label} should exist`);
}

async function fieldValue(id) {
  return driver.executeScript(`return document.getElementById(${JSON.stringify(id)}).value;`);
}

async function setFieldValue(id, value) {
  await driver.executeScript(
    `const el = document.getElementById(${JSON.stringify(id)});
     el.focus();
     const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
     Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
     if (typeof el.setSelectionRange === 'function') el.setSelectionRange(el.value.length, el.value.length);
     el.dispatchEvent(new Event('input', { bubbles: true }));`
  );
}

async function suggestionLabels() {
  return shadow(
    'return Array.from(root.querySelectorAll(".ife-suggest .ife-suggest-item .ife-suggest-label")).map((node) => node.textContent);'
  );
}

async function activeSuggestion() {
  return shadow(
    'return root.querySelector(".ife-suggest .ife-suggest-item.is-active .ife-suggest-label")?.textContent || "";'
  );
}

async function screenshot(name) {
  await sleep(350);
  const base64 = await driver.takeScreenshot();
  const file = path.join(docsDir, name);
  fs.writeFileSync(file, Buffer.from(base64, 'base64'));
  console.log('screenshot:', path.relative(root, file));
}

async function screenshotElement(name, locator) {
  await sleep(250);
  const element = await driver.findElement(locator);
  const base64 = await element.takeScreenshot();
  const file = path.join(docsDir, name);
  fs.writeFileSync(file, Buffer.from(base64, 'base64'));
  console.log('screenshot:', path.relative(root, file));
}

async function prepareTestBuild() {
  const zip = await JSZip.loadAsync(fs.readFileSync(zipPath));
  const content = await zip.file('content.js').async('string');
  const patched = content.replace(
    "attachShadow({ mode: 'closed' })",
    "attachShadow({ mode: 'open' })"
  );
  assert.notEqual(patched, content, 'test build must open the shadow root for automation');
  zip.file('content.js', patched);
  const output = path.join(root, 'web-ext-artifacts', `formenter-${VERSION}-e2e.zip`);
  fs.writeFileSync(output, await zip.generateAsync({ type: 'nodebuffer' }));
  return output;
}

async function getExtensionUuid() {
  await driver.setContext('chrome');
  try {
    const uuid = await driver.executeScript(function (id) {
      try {
        Services.prefs.savePrefFile(null);
        const raw = Services.prefs.getStringPref('extensions.webextensions.uuids', '{}');
        const map = JSON.parse(raw);
        return map[id] || null;
      } catch (_) {
        return null;
      }
    }, EXT_ID);
    if (uuid) return uuid;

    return await driver.executeScript(function (id) {
      try {
        const globalPolicy = typeof WebExtensionPolicy !== 'undefined' ? WebExtensionPolicy : null;
        const policy = globalPolicy && globalPolicy.getByID ? globalPolicy.getByID(id) : null;
        return policy ? policy.mozExtensionHostname : null;
      } catch (_) {
        return null;
      }
    }, EXT_ID);
  } finally {
    await driver.setContext('content');
  }
}

async function main() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/`;

  const options = new firefox.Options();
  if (fs.existsSync(firefoxBinary)) options.setBinary(firefoxBinary);
  options.setPreference('intl.locale.requested', 'en-US');
  options.setPreference('intl.accept_languages', 'en-US,en');
  options.setPreference('ui.systemUsesDarkTheme', 0);
  options.setPreference('browser.startup.page', 0);
  options.setPreference('browser.shell.checkDefaultBrowser', false);
  options.setPreference('datareporting.policy.dataSubmissionEnabled', false);
  options.setPreference('toolkit.telemetry.enabled', false);
  options.addArguments('-headless');

  driver = await new Builder().forBrowser('firefox').setFirefoxOptions(options).build();
  await driver.manage().window().setRect({ width: 1220, height: 860, x: 0, y: 0 });

  console.log('installing temporary test add-on...');
  const testBuild = await prepareTestBuild();
  await driver.installWebExtension(testBuild, { permanent: false });
  await sleep(900);

  console.log('open demo page...');
  await driver.get(baseUrl);
  await waitFor(async () => (await markerCount()) === 5, 15000, 'five field markers should appear');
  console.log('markers:', await markerCount());
  assert.equal(
    await shadow('return root.querySelectorAll(".ife-marker.is-visible").length;'),
    0,
    'markers should stay hidden until a field is hovered'
  );
  await driver.executeScript(
    "document.getElementById('fullName').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));"
  );
  await waitFor(
    async () => (await shadow('return root.querySelectorAll(".ife-marker.is-visible").length;')) === 1,
    3000,
    'hovering a field should reveal its marker'
  );
  await driver.executeScript(
    "document.getElementById('fullName').dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));"
  );
  await waitFor(
    async () => (await shadow('return root.querySelectorAll(".ife-marker.is-visible").length;')) === 0,
    3000,
    'leaving a field should hide its marker'
  );
  console.log('hover-only markers ok');

  const greeting = 'Hello! How can I help you?';
  await openMenuForMarker(0);
  const labels = await itemLabels();
  assert.ok(labels.includes(greeting), 'English prepared texts should be active');
  assert.ok(labels.includes('Best regards,'));
  assert.ok(labels.includes('Generate password'));
  assert.ok(labels.includes('First prepared text | Second prepared text'));
  await screenshot('menu.png');

  await clickMenuItem(greeting);
  await waitFor(async () => (await fieldValue('fullName')) === greeting, 5000, 'prepared text should fill the field');
  console.log('single insertion ok');

  // Inline suggestions: typing a prefix shows matching prepared texts, completion works from the keyboard.
  await setFieldValue('fullName', 'Bes');
  await waitFor(async () => (await suggestionLabels())[0] === 'Best regards,', 6000, 'typing Bes should suggest Best regards,');
  await driver.actions().sendKeys(Key.ENTER).perform();
  await waitFor(async () => (await fieldValue('fullName')) === 'Best regards,', 5000, 'Enter should accept the suggestion');
  assert.equal(await shadow('return root.querySelectorAll(".ife-suggest").length;'), 0, 'suggestion popup should close after accepting');

  await setFieldValue('fullName', 'Hel');
  await waitFor(async () => (await suggestionLabels())[0] === greeting, 6000, 'typing Hel should suggest the greeting');
  await driver.actions().sendKeys(Key.TAB).perform();
  await waitFor(async () => (await fieldValue('fullName')) === greeting, 5000, 'Tab should accept the suggestion');
  console.log('inline suggestions: Enter and Tab completion ok');

  // Add CENGİZ KEMEÇ through the add panel, then complete it from "CEN".
  await setFieldValue('fullName', 'CENGİZ KEMEÇ');
  await openMenuForMarker(0);
  const openedAdd = await shadow(
    `const action = root.querySelector('.ife-menu .ife-quick .ife-action');
     if (!action) return false;
     action.click();
     return true;`
  );
  assert.equal(openedAdd, true);
  await waitFor(async () => {
    return shadow('return !!root.querySelector(".ife-menu .ife-panel .ife-btn.primary");');
  }, 4000, 'add panel should open for the inline suggestion snippet');
  assert.equal(await shadow('return root.querySelector(".ife-panel textarea").value;'), 'CENGİZ KEMEÇ');
  await shadow('root.querySelector(".ife-panel .ife-btn.primary").click(); return true;');
  await waitFor(async () => (await itemLabels()).includes('CENGİZ KEMEÇ'), 6000, 'CENGİZ KEMEÇ should be saved');
  await shadow('root.querySelector(".ife-menu .ife-close")?.click(); return true;');

  await setFieldValue('fullName', 'Sayın CEN');
  await waitFor(async () => (await suggestionLabels())[0] === 'CENGİZ KEMEÇ', 6000, 'CEN should suggest CENGİZ KEMEÇ');
  const highlighted = await shadow(
    `const label = root.querySelector('.ife-suggest-item .ife-suggest-label');
     if (!label) return null;
     return {
       typed: label.querySelector('.ife-suggest-typed')?.textContent || '',
       rest: label.querySelector('.ife-suggest-rest')?.textContent || ''
     };`
  );
  assert.deepEqual(highlighted, { typed: 'CEN', rest: 'GİZ KEMEÇ' }, 'typed prefix and completion should be highlighted');
  await driver.actions().sendKeys(Key.ENTER).perform();
  await waitFor(
    async () => (await fieldValue('fullName')) === 'Sayın CENGİZ KEMEÇ',
    5000,
    'inline completion should replace only the typed word'
  );

  // Add a similar snippet at the top with Ctrl-click; the more frequently used item must still rank first.
  await setFieldValue('fullName', 'CENGİZ KEMEÇ (iş)');
  await openMenuForMarker(0);
  const quickAdded = await shadow(
    `const action = root.querySelector('.ife-menu .ife-quick .ife-action');
     if (!action) return false;
     action.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));
     return true;`
  );
  assert.equal(quickAdded, true);
  await waitFor(async () => (await itemLabels())[0] === 'CENGİZ KEMEÇ (iş)', 6000, 'Ctrl-click add should put the item at the top');
  await shadow('root.querySelector(".ife-menu .ife-close")?.click(); return true;');

  await setFieldValue('fullName', 'CEN');
  await waitFor(async () => (await suggestionLabels()).length === 2, 6000, 'two CEN suggestions should appear');
  let suggestions = await suggestionLabels();
  assert.deepEqual(
    suggestions,
    ['CENGİZ KEMEÇ', 'CENGİZ KEMEÇ (iş)'],
    'the most used suggestion should rank above a newer item at the top of the profile'
  );
  assert.equal(
    await shadow('return root.querySelector(".ife-suggest-item .ife-suggest-meta")?.textContent || "";'),
    '×1',
    'usage count should be shown on the suggestion'
  );
  await waitFor(async () => (await shadow('return !!root.querySelector(".ife-toast.show");')) === false, 5000, 'toast should fade before the screenshot');
  await screenshot('suggestions.png');
  await driver.actions().sendKeys(Key.ARROW_DOWN).perform();
  await waitFor(async () => (await activeSuggestion()) === 'CENGİZ KEMEÇ (iş)', 3000, 'ArrowDown should select the next suggestion');
  await driver.actions().sendKeys(Key.ARROW_UP).perform();
  await waitFor(async () => (await activeSuggestion()) === 'CENGİZ KEMEÇ', 3000, 'ArrowUp should select the previous suggestion');
  await driver.actions().sendKeys(Key.ENTER).perform();
  await waitFor(async () => (await fieldValue('fullName')) === 'CENGİZ KEMEÇ', 5000, 'the top suggestion should complete the field');

  await setFieldValue('fullName', 'CEN');
  await waitFor(async () => (await suggestionLabels()).length === 2, 6000, 'suggestions should open again');
  await driver.actions().sendKeys(Key.ESCAPE).perform();
  await waitFor(async () => (await shadow('return root.querySelectorAll(".ife-suggest").length;')) === 0, 3000, 'Escape should close suggestions');
  assert.equal(await fieldValue('fullName'), 'CEN', 'Escape should leave the typed text alone');
  await setFieldValue('fullName', '');
  console.log('inline suggestions: Turkish prefix, frequency ranking, navigation and Escape ok');

  await openMenuForMarker(1);
  await clickMenuItem('First prepared text | Second prepared text');
  await waitFor(async () => (await fieldValue('email')) === 'First prepared text', 5000, 'multi-fill first segment');
  assert.equal(await fieldValue('phone'), 'Second prepared text');
  console.log('multi-field insertion ok');

  await openMenuForMarker(4);
  await clickMenuItem('Generate password');
  await waitFor(async () => (await fieldValue('message')).length === 16, 5000, 'password macro should insert 16 chars');
  console.log('password macro ok');

  for (const id of ['fullName', 'email', 'phone', 'address', 'message']) await setFieldValue(id, '');
  await openMenuForMarker(0);
  await clickMenuItem(greeting, { shift: true });
  await waitFor(async () => (await fieldValue('message')) === greeting, 5000, 'shift should fill fields below');
  assert.equal(await fieldValue('email'), greeting);
  console.log('shift fill ok');

  await driver.executeScript(
    `const el = document.getElementById('fullName');
     el.focus();
     el.value = 'Hello world';
     el.setSelectionRange(6, 11);`
  );
  await openMenuForMarker(0);
  await clickMenuItem('Best regards,', { ctrl: true });
  await waitFor(async () => (await fieldValue('fullName')) === 'Hello Best regards,', 5000, 'ctrl should insert at cursor');
  console.log('ctrl insert ok');

  await setFieldValue('phone', '555-1234');
  await openMenuForMarker(2);
  const openedPanel = await shadow(
    `const action = root.querySelector('.ife-menu .ife-quick .ife-action');
     if (!action) return false;
     action.click();
     return true;`
  );
  assert.equal(openedPanel, true);
  await waitFor(async () => {
    return shadow('return !!root.querySelector(".ife-menu .ife-panel .ife-btn.primary");');
  }, 4000, 'add panel should open');
  assert.equal(await shadow('return root.querySelector(".ife-panel textarea").value;'), '555-1234');
  await shadow('root.querySelector(".ife-panel .ife-btn.primary").click(); return true;');
  await waitFor(async () => {
    const items = await itemLabels();
    return items.includes('555-1234');
  }, 6000, 'panel save should append an item');
  console.log('add to profile ok');
  await shadow('root.querySelector(".ife-menu .ife-close")?.click(); return true;');

  await sleep(400);
  let uuid = null;
  try {
    uuid = await getExtensionUuid();
  } catch (error) {
    console.warn('could not read UUID through chrome context:', error.message);
  }
  assert.ok(uuid, 'extension UUID should be available for options page');

  console.log('open options page...');
  const demoHandle = await driver.getWindowHandle();
  await driver.switchTo().newWindow('tab');
  const optionsHandle = await driver.getWindowHandle();
  await driver.get(`moz-extension://${uuid}/options/options.html`);
  await waitFor(async () => (await driver.findElements(By.css('#profileList button'))).length >= 1, 12000);
  await waitFor(async () => (await driver.findElement(By.id('profileName'))).getAttribute('value') !== '');
  await driver.manage().window().setRect({ width: 1280, height: 1180, x: 0, y: 0 });
  await screenshot('options.png');
  assert.equal(
    await driver.findElement(By.id('suggestToggle')).isSelected(),
    true,
    'inline suggestions should be enabled by default in options'
  );

  const insertResponse = await driver.executeScript(async () => {
    const tabs = await browser.tabs.query({});
    const demo = tabs.find((tab) => tab.url && tab.url.startsWith('http://127.0.0.1'));
    if (!demo) return { ok: false, error: 'no-demo-tab' };
    return browser.tabs.sendMessage(demo.id, { type: 'ui:insert-item', raw: 'Best regards,' });
  });
  assert.equal(insertResponse && insertResponse.ok, true, 'extension page should insert a prepared text');
  await driver.switchTo().window(demoHandle);
  await waitFor(async () => (await fieldValue('phone')) === 'Best regards,', 6000, 'popup-style insertion should fill the last field');
  await driver.switchTo().window(optionsHandle);
  console.log('extension-page text insertion ok');

  await driver.findElement(By.id('newProfile')).click();
  await waitFor(async () => (await driver.findElements(By.css('#profileList button'))).length === 2, 8000);
  await driver.findElement(By.id('profileName')).clear();
  await driver.findElement(By.id('profileName')).sendKeys('Work');
  await waitFor(async () => {
    const status = await driver.findElement(By.id('saveStatus')).getText();
    return status === 'Saved';
  }, 8000, 'profile name should autosave');
  console.log('options autosave ok');

  const profileButtons = await driver.findElements(By.css('#profileList button'));
  let switchedBack = false;
  for (const button of profileButtons) {
    if ((await button.getText()).includes('Prepared texts')) {
      await button.click();
      switchedBack = true;
      break;
    }
  }
  assert.equal(switchedBack, true, 'the prepared texts profile should still exist');
  await waitFor(
    async () => (await driver.executeScript("return document.getElementById('profileName').value")) === 'Prepared texts',
    10000,
    'the prepared texts profile should be selected'
  );
  await driver.findElement(By.id('makeActive')).click();
  await waitFor(async () => driver.findElement(By.id('activeBadge')).isDisplayed(), 10000);
  console.log('active profile switch ok');

  await driver.findElement(By.id('syncToggle')).click();
  await waitFor(async () => driver.findElement(By.id('syncToggle')).isSelected(), 10000, 'sync should turn on');
  await sleep(600);
  await driver.findElement(By.id('syncToggle')).click();
  await waitFor(async () => !(await driver.findElement(By.id('syncToggle')).isSelected()), 10000, 'sync should turn off');
  console.log('sync toggle ok');

  await driver.executeScript(
    `const select = document.getElementById('languageSelect');
     select.value = 'tr';
     select.dispatchEvent(new Event('change', { bubbles: true }));`
  );
  await waitFor(async () => (await driver.executeScript('return document.documentElement.lang')) === 'tr', 10000);
  const title = await driver.findElement(By.css('h1')).getText();
  assert.ok(title.includes('Formenter seçenekleri'), 'Turkish options title should render');
  await screenshot('options-tr.png');
  console.log('language switch ok');

  await driver.get(`moz-extension://${uuid}/popup/popup.html`);
  await waitFor(async () => (await driver.findElements(By.css('#profileSelect option'))).length === 2, 8000);
  await waitFor(async () => (await driver.findElements(By.css('#textList .text-item'))).length >= 5, 8000);
  const openMenuText = await driver.findElement(By.id('openMenu')).getText();
  assert.ok(openMenuText.includes('metinlerini'), 'popup should be Turkish');
  assert.ok((await driver.findElements(By.css('#textList .text-item'))).length >= 5, 'popup should list prepared texts');
  await screenshotElement('popup.png', By.tagName('body'));
  console.log('popup ok');

  console.log('site access allowlist...');
  await driver.get(`moz-extension://${uuid}/options/options.html`);
  await waitFor(
    async () => (await driver.executeScript("return document.getElementById('siteAccess') && document.getElementById('siteAccess').value")) === 'all',
    10000,
    'options page should load the default site access'
  );

  const siteMarkerCount = async function () {
    await driver.switchTo().window(demoHandle);
    return await driver.executeScript(function () {
      const host = document.querySelector('#formenter-overlay');
      if (!host || !host.shadowRoot) return -1;
      return host.shadowRoot.querySelectorAll('.ife-marker').length;
    });
  };

  await driver.switchTo().window(optionsHandle);
  await driver.executeScript(
    `const select = document.getElementById('siteAccess');
     select.value = 'allowlist';
     select.dispatchEvent(new Event('change', { bubbles: true }));`
  );
  await waitFor(
    async () => (await driver.executeScript("return document.getElementById('siteAccessList').classList.contains('hidden')")) === false,
    10000,
    'site list should open in allowlist mode'
  );
  await waitFor(async () => (await siteMarkerCount()) === 0, 12000, 'markers should disappear when no site is allowed');
  console.log('empty allowlist hides markers');

  await driver.switchTo().window(optionsHandle);
  await driver.executeScript(
    `document.getElementById('siteInput').value = '127.0.0.1';
     document.getElementById('siteForm').requestSubmit();`
  );
  await waitFor(async () => (await driver.findElements(By.css('#siteList li'))).length === 1, 10000, 'site should be added');
  await waitFor(async () => (await siteMarkerCount()) > 0, 12000, 'markers should appear on the allowed site');
  console.log('allowed site shows markers without reload');

  await driver.switchTo().window(optionsHandle);
  await driver.findElement(By.css('#siteList li button')).click();
  await waitFor(async () => (await driver.findElements(By.css('#siteList li'))).length === 0, 10000, 'site should be removed');
  await waitFor(async () => (await siteMarkerCount()) === 0, 12000, 'markers should disappear after removal');
  console.log('removing the site hides markers');

  await driver.switchTo().window(optionsHandle);
  await driver.executeScript(
    `const select = document.getElementById('siteAccess');
     select.value = 'all';
     select.dispatchEvent(new Event('change', { bubbles: true }));`
  );
  await waitFor(async () => (await siteMarkerCount()) > 0, 12000, 'markers should return in all-sites mode');
  console.log('site access reset to all websites');

  console.log('\nALL E2E CHECKS PASSED');
}

try {
  await main();
} catch (error) {
  console.error('\nE2E FAILED:', error);
  if (driver) {
    try {
      const base64 = await driver.takeScreenshot();
      fs.writeFileSync(path.join(docsDir, 'e2e-failure.png'), Buffer.from(base64, 'base64'));
      console.error('failure screenshot: docs/e2e-failure.png');
    } catch (_) {}
  }
  process.exitCode = 1;
} finally {
  if (driver) {
    try {
      await driver.quit();
    } catch (_) {}
  }
  await new Promise((resolve) => server.close(resolve));
}
