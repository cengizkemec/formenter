'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

require('../shared/core.js');
require('../shared/i18n.js');
require('../content-style.js');

const IFE = globalThis.IFE;
const root = path.join(__dirname, '..');

test('core exposes the expected version and limits', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(IFE.VERSION, manifest.version);
  assert.equal(IFE.MAX_PROFILES, 64);
  assert.ok(IFE.CONTENT_CSS.includes('.ife-menu'));
  assert.ok(IFE.CONTENT_CSS.includes('.ife-marker'));
});

test('parseLine understands labels, separators, styles and multi-fill', () => {
  const item = IFE.parseLine('my_login~~my_password##Login + password');
  assert.equal(item.type, 'item');
  assert.equal(item.label, 'Login + password');
  assert.deepEqual(item.segments, ['my_login', 'my_password']);

  assert.equal(IFE.parseLine('---').type, 'separator');
  assert.equal(IFE.parseLine('   ').type, 'empty');

  const styled = IFE.parseLine('Value$Bold$$Red$##Name');
  assert.deepEqual(styled.styles, ['bold', 'red']);
  assert.equal(styled.label, 'Name');
});

test('menuLabel hides macros and falls back to readable labels', () => {
  const t = IFE.makeT('en');
  assert.equal(IFE.menuLabel(IFE.parseLine('1234##My password'), t), 'My password');
  assert.equal(IFE.menuLabel(IFE.parseLine('Hello $OldText$'), t), 'Hello');
  assert.equal(IFE.menuLabel(IFE.parseLine('$GeneratePassword,16$'), t), 'Generated password');
  assert.equal(
    IFE.menuLabel(IFE.parseLine('line1@@line2'), t),
    'line1 ↵ line2'
  );
});

test('resolveMacros handles OldText, RandomText and styling macros', () => {
  const ctx = { settings: IFE.normalizeSettings(), lastPassword: 'prev', oldText: 'John' };
  assert.equal(IFE.resolveMacros('Hi $OldText$!', ctx), 'Hi John!');
  assert.equal(IFE.resolveMacros('$Bold$$Red$Hello', ctx), 'Hello');
  assert.equal(IFE.resolveMacros('$LastPassword$', ctx), 'prev');

  const random = IFE.resolveMacros('$RandomText,Sincerely,Best regards,Yours$', ctx);
  assert.ok(['Sincerely', 'Best regards', 'Yours'].includes(random));

  const generated = IFE.resolveMacros('$GeneratePassword,18$', ctx);
  assert.equal(generated.length, 18);
  assert.equal(ctx.generatedPassword, generated);

  const repeated = IFE.resolveMacros('$GeneratePassword,18$/$LastPassword$', { settings: IFE.normalizeSettings() });
  const parts = repeated.split('/');
  assert.equal(parts[0], parts[1]);
});

test('password macros support exact counts and custom symbol sets', () => {
  const settings = IFE.normalizeSettings();

  const exact = IFE.generatePasswordFromMacro(',U5,L4,N3', settings).password;
  assert.equal(exact.length, 12);
  assert.equal((exact.match(/[A-Z]/g) || []).length, 5);
  assert.equal((exact.match(/[a-z]/g) || []).length, 4);
  assert.equal((exact.match(/[0-9]/g) || []).length, 3);

  const symbols = IFE.generatePasswordFromMacro(',S9!?%*(+=CommaDollar', settings).password;
  assert.equal(symbols.length, 9);
  for (const char of symbols) {
    assert.ok('!?%*(+=,$'.includes(char), `unexpected symbol ${char}`);
  }

  const copied = IFE.generatePasswordFromMacro(',16,C', settings);
  assert.equal(copied.password.length, 16);
  assert.equal(copied.copy, true);

  const safe = IFE.generatePasswordFromMacro(',24,X', settings).password;
  assert.equal(safe.length, 24);
  assert.ok(!/[O0Il1]/.test(safe), 'similar characters should be excluded');
});

test('resolveItem returns segments, newlines and generated password', () => {
  const item = IFE.parseLine('$GeneratePassword,12$~~second@@line');
  const resolved = IFE.resolveItem(item, { settings: IFE.normalizeSettings() });
  assert.equal(resolved.segments.length, 2);
  assert.equal(resolved.segments[0].length, 12);
  assert.equal(resolved.segments[1], 'second\nline');
  assert.equal(resolved.generatedPassword, resolved.segments[0]);
});

test('suggestItems completes typed prefixes with Turkish-aware matching', () => {
  assert.equal(IFE.foldSearch('CENGİZ KEMEÇ'), 'cengiz kemec');
  assert.equal(IFE.foldSearch('CİN'), IFE.foldSearch('CIN'));
  assert.equal(IFE.foldSearch('IŞIK'), 'isik');

  const profile = {
    lines: [
      'CENGİZ KEMEÇ',
      'Merhaba! Size nasıl yardımcı olabilirim?',
      '$GeneratePassword,16$##Generate password',
      'First prepared text~~Second prepared text',
      'CENK YILMAZ',
      'Lütfen bekle@@İkinci satır',
      'CENGİZ KEMEÇ'
    ],
    usage: {
      'CENGİZ KEMEÇ': { count: 4, lastUsed: 300 },
      'CENK YILMAZ': { count: 1, lastUsed: 400 }
    }
  };

  const rows = IFE.suggestItems(profile, { value: 'cen', caretStart: 3 });
  assert.equal(rows.length, 2, 'dynamic, multi-field, duplicate and unrelated items are skipped');
  assert.equal(rows[0].text, 'CENGİZ KEMEÇ');
  assert.equal(rows[0].count, 4);
  assert.equal(rows[0].rank, 0);
  assert.equal(rows[0].rangeStart, 0);
  assert.equal(rows[0].rangeEnd, 3);
  assert.equal(rows[0].matchStart, 0);
  assert.equal(rows[0].matchEnd, 3);
  assert.equal(rows[1].text, 'CENK YILMAZ', 'more used items rank first');

  const upper = IFE.suggestItems(profile, { value: 'CEN', caretStart: 3 });
  assert.equal(upper[0].text, 'CENGİZ KEMEÇ');

  const word = IFE.suggestItems(profile, { value: 'Sayın cen lütfen', caretStart: 9 });
  assert.equal(word[0].text, 'CENGİZ KEMEÇ');
  assert.equal(word[0].rangeStart, 6);
  assert.equal(word[0].rangeEnd, 9);
  assert.equal(word[0].rank, 1);
  assert.equal(word[0].matchStart, 0);
  assert.equal(word[0].matchEnd, 3);

  const cenk = IFE.suggestItems(profile, { value: 'CENK', caretStart: 4 });
  assert.equal(cenk.length, 1);
  assert.equal(cenk[0].text, 'CENK YILMAZ');
  assert.equal(IFE.suggestItems(profile, { value: 'CENK YILMAZ', caretStart: 11 }).length, 0);
  assert.equal(IFE.suggestItems(profile, { value: 'cen ', caretStart: 4 }).length, 0);

  const area = IFE.suggestItems(profile, { value: 'Lütfen', caretStart: 6, multiline: true });
  assert.equal(area[0].text, 'Lütfen bekle\nİkinci satır');
  const single = IFE.suggestItems(profile, { value: 'Lütfen', caretStart: 6, multiline: false });
  assert.equal(single[0].text, 'Lütfen bekle İkinci satır');
});

test('profile usage stats normalize, bump and merge', () => {
  const profiles = IFE.normalizeProfiles([
    {
      id: 'p1',
      name: 'Work',
      lines: ['Alpha', 'Beta', 'Gamma'],
      usage: {
        Alpha: { count: 3, lastUsed: 100 },
        Beta: { count: 0, lastUsed: 200 },
        Gamma: { count: -2, lastUsed: 300 },
        Missing: { count: 9, lastUsed: 400 }
      },
      createdAt: 1,
      updatedAt: 50
    }
  ]);
  assert.deepEqual(profiles[0].usage, { Alpha: { count: 3, lastUsed: 100 } });
  assert.equal(IFE.bumpUsage(profiles[0], 'Alpha', 500), true);
  assert.deepEqual(profiles[0].usage.Alpha, { count: 4, lastUsed: 500 });
  assert.equal(IFE.bumpUsage(profiles[0], 'Missing', 500), false);

  const merged = IFE.mergeProfiles(
    [{ id: 'p1', name: 'Work', lines: ['Alpha'], usage: { Alpha: { count: 2, lastUsed: 10 } }, updatedAt: 10 }],
    [{ id: 'p1', name: 'Work', lines: ['Alpha'], usage: { Alpha: { count: 5, lastUsed: 20 } }, updatedAt: 5 }]
  );
  assert.deepEqual(merged[0].usage, { Alpha: { count: 5, lastUsed: 20 } });
});

test('inline suggestions setting defaults to on and can be disabled', () => {
  assert.equal(IFE.normalizeSettings().suggestionsEnabled, true);
  assert.equal(IFE.normalizeSettings({ suggestionsEnabled: false }).suggestionsEnabled, false);
});

test('normalizeProfiles enforces limits and unique ids', () => {
  const profiles = IFE.normalizeProfiles([
    { id: 'p_one', name: 'One', lines: ['a', '', 'b'], createdAt: 1, updatedAt: 2 },
    { id: 'p_one', name: 'Duplicate', lines: ['c'], createdAt: 1, updatedAt: 2 },
    { name: '', lines: ['d'] }
  ]);
  assert.equal(profiles.length, 3);
  assert.notEqual(profiles[0].id, profiles[1].id);
  assert.deepEqual(profiles[0].lines, ['a', 'b']);
  assert.equal(profiles[1].name, 'Duplicate');
  assert.equal(profiles[2].name, 'Profile');

  const many = IFE.normalizeProfiles(
    Array.from({ length: 100 }, (_, i) => ({ id: 'p' + i, name: 'P' + i, lines: ['x'] }))
  );
  assert.equal(many.length, IFE.MAX_PROFILES);
});

test('site patterns normalize to Firefox match patterns', () => {
  assert.equal(IFE.normalizeSitePattern('example.com'), '*://example.com/*');
  assert.equal(IFE.normalizeSitePattern('*.example.com'), '*://*.example.com/*');
  assert.equal(IFE.normalizeSitePattern('https://mail.example.com/inbox/'), 'https://mail.example.com/inbox/*');
  assert.equal(IFE.normalizeSitePattern('http://example.com:8080/path'), 'http://example.com/path');
  assert.equal(IFE.normalizeSitePattern('*'), '*://*/*');
  assert.equal(IFE.normalizeSitePattern('javascript:alert(1)'), '');
  assert.equal(IFE.normalizeSitePattern('ftp://example.com'), '');
  assert.equal(IFE.normalizeSitePattern('not a url'), '');

  assert.deepEqual(
    IFE.normalizeSites(['example.com', '*://example.com/*', 'not a url']),
    ['*://example.com/*']
  );
  assert.equal(
    IFE.normalizeSites(Array.from({ length: IFE.MAX_SITES + 20 }, (_, i) => 'site' + i + '.example')).length,
    IFE.MAX_SITES
  );
});

test('allowlist gates URLs by scheme, host and path', () => {
  const allow = IFE.normalizeSettings({
    siteAccess: 'allowlist',
    sites: ['example.com', '*.github.com', 'https://mail.example.com/inbox/*']
  });

  assert.equal(IFE.isUrlAllowed('https://example.com/a', allow), true);
  assert.equal(IFE.isUrlAllowed('http://example.com/', allow), true);
  assert.equal(IFE.isUrlAllowed('https://gist.github.com/x', allow), true);
  assert.equal(IFE.isUrlAllowed('https://github.com/x', allow), true);
  assert.equal(IFE.isUrlAllowed('https://mail.example.com/inbox/x', allow), true);
  assert.equal(IFE.isUrlAllowed('https://mail.example.com/other', allow), false);
  assert.equal(IFE.isUrlAllowed('https://evil-example.com/', allow), false);
  assert.equal(IFE.isUrlAllowed('about:blank', allow), false);

  assert.equal(IFE.isUrlAllowed('https://example.com/', IFE.normalizeSettings()), true);
  assert.equal(
    IFE.isUrlAllowed('https://example.com/', IFE.normalizeSettings({ siteAccess: 'allowlist', sites: [] })),
    false
  );
  assert.equal(IFE.siteFromUrl('https://Example.com/path?q=1'), '*://example.com/*');
  assert.deepEqual(IFE.sitePatterns({ siteAccess: 'all' }), ['*://*/*']);
});

test('mergeStates keeps newer profiles and a valid active id', () => {  const older = {
    profiles: [
      { id: 'a', name: 'A', lines: ['old'], updatedAt: 10 },
      { id: 'b', name: 'B', lines: ['b'], updatedAt: 10 }
    ],
    activeProfileId: 'a'
  };
  const newer = {
    profiles: [
      { id: 'a', name: 'A', lines: ['new'], updatedAt: 20 },
      { id: 'c', name: 'C', lines: ['c'], updatedAt: 20 }
    ],
    activeProfileId: 'c'
  };
  const merged = IFE.mergeStates(older, newer);
  assert.equal(merged.profiles.length, 3);
  assert.deepEqual(merged.profiles.find((p) => p.id === 'a').lines, ['new']);
  assert.equal(merged.activeProfileId, 'a');

  const merged2 = IFE.mergeStates({ profiles: [], activeProfileId: null }, newer);
  assert.equal(merged2.activeProfileId, 'c');
});

test('translation dictionaries have identical keys and placeholders', () => {
  const en = IFE.STRINGS.en;
  const tr = IFE.STRINGS.tr;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(tr).sort());

  for (const key of Object.keys(en)) {
    const placeholders = (text) => (String(text).match(/\{[a-z]+\}/gi) || []).sort();
    assert.deepEqual(placeholders(en[key]), placeholders(tr[key]), `placeholder mismatch in ${key}`);
  }
});

test('manifest is a valid Firefox MV3 manifest with existing assets', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, '__MSG_extName__');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.background.scripts[0], 'shared/core.js');
  assert.equal(manifest.background.service_worker, undefined);
  assert.equal(manifest.browser_specific_settings.gecko.id, 'formenter@cengizkemec.github.io');
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions.required, ['none']);
  assert.ok(manifest.permissions.includes('storage'));
  assert.ok(manifest.host_permissions.includes('<all_urls>'));

  const files = new Set();
  for (const script of manifest.background.scripts) files.add(script);
  for (const script of manifest.content_scripts[0].js) files.add(script);
  for (const icon of Object.values(manifest.icons)) files.add(icon);
  for (const icon of Object.values(manifest.action.default_icon)) files.add(icon);
  files.add(manifest.action.default_popup);
  files.add(manifest.options_ui.page);
  for (const file of files) {
    assert.ok(fs.existsSync(path.join(root, file)), `missing ${file}`);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.version, manifest.version);
});

test('English and Turkish locale messages are complete', () => {
  for (const locale of ['en', 'tr']) {
    const data = JSON.parse(fs.readFileSync(path.join(root, '_locales', locale, 'messages.json'), 'utf8'));
    for (const key of ['extName', 'extDescription', 'actionTitle', 'cmdOpenMenu', 'cmdSaveField']) {
      assert.equal(typeof data[key].message, 'string');
      assert.ok(data[key].message.trim().length > 0);
    }
  }
});

test('all referenced local HTML assets exist', () => {
  for (const htmlFile of ['options/options.html', 'popup/popup.html']) {
    const html = fs.readFileSync(path.join(root, htmlFile), 'utf8');
    const folder = path.dirname(htmlFile);
    const references = [
      ...html.matchAll(/(?:src|href)="([^"]+)"/g)
    ].map((match) => match[1]);
    for (const reference of references) {
      if (/^(https?:|#)/.test(reference)) continue;
      const resolved = path.normalize(path.join(root, folder, reference));
      assert.ok(fs.existsSync(resolved), `missing ${reference} referenced from ${htmlFile}`);
    }
  }
});

test('generated PNG icons have valid signatures and dimensions', () => {
  for (const size of [16, 32, 48, 96, 128]) {
    const file = path.join(root, 'icons', `icon${size}.png`);
    const data = fs.readFileSync(file);
    assert.deepEqual(
      Array.from(data.subarray(0, 8)),
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    );
    assert.equal(data.readUInt32BE(16), size);
    assert.equal(data.readUInt32BE(20), size);
  }
});

test('estimateBytes is stable for unicode profiles', () => {
  const bytes = IFE.estimateBytes({ name: 'Şifre 😺', lines: ['İstanbul', '象形文字'] });
  assert.ok(bytes > 20);
  assert.equal(IFE.formatBytes(2048), '2.0 KB');
});
