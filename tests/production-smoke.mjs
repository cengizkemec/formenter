/*
 * Production-build smoke test: installs the actual unsigned build, verifies the
 * closed shadow root, and inserts the first profile item with Ctrl+1.
 *
 * Usage: node tests/production-smoke.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Builder, By, Key } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';

process.env.MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = '1';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const zipPath = path.join(root, 'web-ext-artifacts', `formenter-${manifest.version}.zip`);
const firefoxBinary = 'C:\\Program Files\\Mozilla Firefox\\firefox.exe';

if (!fs.existsSync(zipPath)) {
  console.error('Build first: node node_modules/web-ext/bin/web-ext.js build');
  process.exit(1);
}

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Formenter production smoke</title></head>
<body style="font-family: system-ui; padding: 40px">
  <h1>Production smoke test</h1>
  <label for="name">Name</label>
  <input id="name" type="text" style="display:block;width:420px;padding:10px;margin-top:6px">
</body></html>`;

const server = http.createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(html);
});

let driver;
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/`;

  const options = new firefox.Options();
  if (fs.existsSync(firefoxBinary)) options.setBinary(firefoxBinary);
  options.setPreference('intl.locale.requested', 'en-US');
  options.setPreference('intl.accept_languages', 'en-US,en');
  options.setPreference('ui.systemUsesDarkTheme', 0);
  options.addArguments('-headless');

  driver = await new Builder().forBrowser('firefox').setFirefoxOptions(options).build();
  await driver.installWebExtension(zipPath, { permanent: false });
  await new Promise((resolve) => setTimeout(resolve, 900));
  await driver.get(url);

  await driver.wait(
    () => driver.executeScript(
      "return !!document.querySelector('#formenter-overlay') && document.querySelector('#formenter-overlay').shadowRoot === null;"
    ),
    12000,
    'production overlay must exist with a closed shadow root'
  );

  const field = await driver.findElement(By.id('name'));
  await field.click();
  await driver.actions().sendKeys('Bes').perform();
  await driver.actions().sendKeys(Key.ENTER).perform();
  await driver.wait(async () => (await field.getAttribute('value')) === 'Best regards,' , 6000);
  console.log('production smoke: inline suggestion accepted with Enter inside closed shadow root');

  await field.click();
  await driver.actions().keyDown(Key.CONTROL).sendKeys('a').keyUp(Key.CONTROL).perform();
  await driver.actions().sendKeys(Key.BACK_SPACE).perform();
  await driver.actions().keyDown(Key.CONTROL).sendKeys('1').keyUp(Key.CONTROL).perform();

  await driver.wait(async () => (await field.getAttribute('value')) === 'Hello! How can I help you?', 6000);
  console.log('PRODUCTION SMOKE PASSED: closed shadow root + inline suggestion + Ctrl+1 insertion');
} catch (error) {
  console.error('PRODUCTION SMOKE FAILED:', error);
  process.exitCode = 1;
} finally {
  if (driver) {
    try {
      await driver.quit();
    } catch (_) {}
  }
  await new Promise((resolve) => server.close(resolve));
}
