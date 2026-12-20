/*
 * InFormEnter+ Open — shared core
 * Independent open-source reimplementation, MIT licensed.
 */
(function (global) {
  'use strict';

  const IFE = (global.IFE = global.IFE || {});

  let manifestVersion = '';
  try {
    manifestVersion = global.browser.runtime.getManifest().version;
  } catch (_) {}
  IFE.VERSION = manifestVersion || '1.3.0';
  IFE.SCHEMA_VERSION = 3;
  IFE.MAX_PROFILES = 64;
  IFE.MAX_LINES = 500;
  IFE.MAX_LINE_LENGTH = 2000;
  IFE.MAX_SITES = 200;
  IFE.MAX_SITE_LENGTH = 500;
  IFE.MAX_USAGE_COUNT = 1000000;
  IFE.SYNC_TOTAL_LIMIT = 100 * 1024;
  IFE.SYNC_PROFILE_LIMIT = 7800;

  const DEFAULT_SPECIALS = '~!?@#$%^*()_+-=[]{}<>';
  const STYLE_NAMES = ['Big', 'Bold', 'Red', 'Green', 'Blue'];
  const STYLE_CLASS = {
    Big: 'big',
    Bold: 'bold',
    Red: 'red',
    Green: 'green',
    Blue: 'blue'
  };
  const MACRO_NAMES = [
    'GeneratePassword',
    'LastPassword',
    'OldText',
    'ClipboardText',
    'RandomText',
    'Big',
    'Bold',
    'Red',
    'Green',
    'Blue'
  ];
  const MACRO_RE = new RegExp('\\$(' + MACRO_NAMES.join('|') + ')((?:,[^$]*)?)\\$', 'g');

  const DEFAULT_SETTINGS = {
    enabled: true,
    suggestionsEnabled: true,
    uiLanguage: 'auto',
    syncEnabled: false,
    siteAccess: 'all',
    sites: [],
    markerSide: 'right',
    password: {
      length: 12,
      upper: true,
      lower: true,
      digits: true,
      symbols: true,
      excludeSimilar: false
    }
  };

  IFE.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  IFE.DEFAULT_SPECIALS = DEFAULT_SPECIALS;

  function clampInt(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function randomId(prefix) {
    const bytes = new Uint8Array(8);
    try {
      if (global.crypto && global.crypto.getRandomValues) {
        global.crypto.getRandomValues(bytes);
      } else {
        for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
      }
    } catch (_) {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    let suffix = '';
    for (let i = 0; i < bytes.length; i++) suffix += bytes[i].toString(36).padStart(2, '0');
    return (prefix || 'p') + '_' + Date.now().toString(36) + suffix.slice(0, 8);
  }

  IFE.newId = randomId;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  IFE.clone = clone;

  const SITE_SCHEME_RE = /^(\*|https?):\/\//i;

  function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalizeHost(value) {
    let host = String(value == null ? '' : value).trim().toLowerCase();
    if (!host) return '';
    if (host === '*') return '*';

    let wildcard = false;
    if (host.slice(0, 2) === '*.') {
      wildcard = true;
      host = host.slice(2);
    }
    if (!host || host.indexOf('*') !== -1) return '';

    host = host.replace(/:\d+$/, '');
    if (!host || host.charAt(0) === '[') return '';

    try {
      const parsed = new URL('http://' + host);
      if (!parsed.hostname || parsed.username || parsed.password || parsed.port) return '';
      host = parsed.hostname.toLowerCase();
    } catch (_) {
      return '';
    }

    if (!host || host.charAt(0) === '.' || host.charAt(host.length - 1) === '.' || host.indexOf('..') !== -1) {
      return '';
    }

    return wildcard ? '*.' + host : host;
  }

  function normalizeSitePattern(raw) {
    if (raw == null) return '';
    let value = String(raw).trim();
    if (!value || value.length > IFE.MAX_SITE_LENGTH || /\s/.test(value)) return '';
    if (/^(javascript|data|about|moz-extension|chrome|resource|file):/i.test(value)) return '';
    if (value === '*') return '*://*/*';

    let scheme = '*';
    const schemeMatch = SITE_SCHEME_RE.exec(value);
    if (schemeMatch) {
      const found = schemeMatch[1].toLowerCase();
      scheme = found === 'http' || found === 'https' ? found : '*';
      value = value.slice(schemeMatch[0].length);
    } else if (value.indexOf('://') !== -1) {
      return '';
    }

    value = value.split('#')[0].split('?')[0];

    const slash = value.indexOf('/');
    let hostPart = slash === -1 ? value : value.slice(0, slash);
    let pathPart = slash === -1 ? '' : value.slice(slash);

    hostPart = hostPart.replace(/:\d+$/, '');
    const host = normalizeHost(hostPart);
    if (!host) return '';

    if (!pathPart) pathPart = '/*';
    if (pathPart.charAt(0) !== '/') pathPart = '/' + pathPart;
    pathPart = pathPart.replace(/\/{2,}/g, '/');
    if (pathPart === '/' || pathPart.charAt(pathPart.length - 1) === '/') pathPart += '*';

    return scheme + '://' + host + pathPart;
  }

  IFE.normalizeSitePattern = normalizeSitePattern;

  function normalizeSites(input) {
    let list = input;
    if (typeof list === 'string') list = list.split(/\r?\n/);
    if (!Array.isArray(list)) return [];

    const out = [];
    const seen = new Set();
    for (const raw of list) {
      if (out.length >= IFE.MAX_SITES) break;
      const pattern = normalizeSitePattern(raw);
      if (!pattern || seen.has(pattern)) continue;
      seen.add(pattern);
      out.push(pattern);
    }
    return out;
  }

  IFE.normalizeSites = normalizeSites;

  function hostMatches(pattern, hostname) {
    const host = String(hostname || '').toLowerCase();
    if (pattern === '*') return true;
    if (pattern.slice(0, 2) === '*.') {
      const base = pattern.slice(2);
      return host === base || host.slice(-(base.length + 1)) === '.' + base;
    }
    return host === pattern;
  }

  function pathMatches(pattern, pathname) {
    if (pattern === '/*') return true;
    const source = escapeRegExp(pattern).replace(/\\\*/g, '.*');
    return new RegExp('^' + source + '$').test(pathname);
  }

  function matchSitePattern(parsed, pattern) {
    const match = /^(\*|https?):\/\/([^/]+)(\/.*)$/.exec(pattern);
    if (!match) return false;
    const scheme = match[1].toLowerCase();
    if (scheme !== '*' && parsed.protocol !== scheme + ':') return false;
    if (!hostMatches(match[2], parsed.hostname)) return false;
    return pathMatches(match[3], parsed.pathname || '/');
  }

  function isUrlAllowed(rawUrl, rawSettings) {
    const settings = normalizeSettings(rawSettings);
    if (settings.siteAccess !== 'allowlist') return true;
    if (!settings.sites.length) return false;

    let parsed;
    try {
      parsed = new URL(String(rawUrl || ''));
    } catch (_) {
      return false;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;

    return settings.sites.some(function (pattern) {
      return matchSitePattern(parsed, pattern);
    });
  }

  IFE.isUrlAllowed = isUrlAllowed;

  function sitePatterns(rawSettings) {
    const settings = normalizeSettings(rawSettings);
    if (settings.siteAccess === 'all') return ['*://*/*'];
    return settings.sites.slice();
  }

  IFE.sitePatterns = sitePatterns;

  function siteFromUrl(rawUrl) {
    try {
      const parsed = new URL(String(rawUrl || ''));
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      if (parsed.hostname.charAt(0) === '[') return '';
      return '*://' + parsed.hostname.toLowerCase() + '/*';
    } catch (_) {
      return '';
    }
  }

  IFE.siteFromUrl = siteFromUrl;

  function normalizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const pw = src.password && typeof src.password === 'object' ? src.password : {};
    return {
      enabled: src.enabled !== false,
      suggestionsEnabled: src.suggestionsEnabled !== false,
      uiLanguage: src.uiLanguage === 'tr' || src.uiLanguage === 'en' ? src.uiLanguage : 'auto',
      syncEnabled: src.syncEnabled === true,
      siteAccess: src.siteAccess === 'allowlist' ? 'allowlist' : 'all',
      sites: normalizeSites(src.sites),
      markerSide: src.markerSide === 'left' ? 'left' : 'right',
      password: {
        length: clampInt(pw.length, 6, 64, 12),
        upper: pw.upper !== false,
        lower: pw.lower !== false,
        digits: pw.digits !== false,
        symbols: pw.symbols !== false,
        excludeSimilar: pw.excludeSimilar === true
      }
    };
  }

  IFE.normalizeSettings = normalizeSettings;

  function normalizeProfiles(input) {
    if (!Array.isArray(input)) return [];
    const seen = new Set();
    const out = [];

    for (const raw of input) {
      if (!raw || typeof raw !== 'object') continue;
      if (out.length >= IFE.MAX_PROFILES) break;

      let id = typeof raw.id === 'string' && /^[a-z0-9_-]{1,64}$/i.test(raw.id) ? raw.id : randomId('p');
      if (seen.has(id)) id = randomId('p');
      seen.add(id);

      const lines = Array.isArray(raw.lines)
        ? raw.lines
            .filter((line) => typeof line === 'string')
            .map((line) => line.replace(/\r/g, '').slice(0, IFE.MAX_LINE_LENGTH))
            .filter((line) => line.trim().length > 0)
            .slice(0, IFE.MAX_LINES)
        : [];

      const createdAt = Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now();
      const updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : createdAt;
      let name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
      if (!name) name = 'Profile';

      out.push({ id, name, lines, usage: normalizeUsage(raw.usage, lines), createdAt, updatedAt });
    }

    return out;
  }

  function normalizeUsage(rawUsage, lines) {
    const usage = {};
    if (!rawUsage || typeof rawUsage !== 'object' || Array.isArray(rawUsage)) return usage;
    for (const line of lines) {
      const entry = rawUsage[line];
      if (!entry || typeof entry !== 'object') continue;
      const count = clampInt(entry.count, 0, IFE.MAX_USAGE_COUNT, 0);
      if (count <= 0) continue;
      const lastUsed = Number.isFinite(Number(entry.lastUsed)) ? Math.max(0, Math.trunc(Number(entry.lastUsed))) : 0;
      usage[line] = { count, lastUsed };
    }
    return usage;
  }

  IFE.normalizeUsage = normalizeUsage;

  function bumpUsage(profile, rawLine, now) {
    if (!profile || typeof rawLine !== 'string' || !Array.isArray(profile.lines)) return false;
    if (profile.lines.indexOf(rawLine) === -1) return false;
    const usage = profile.usage && typeof profile.usage === 'object' && !Array.isArray(profile.usage) ? profile.usage : {};
    const previous = usage[rawLine] && typeof usage[rawLine] === 'object' ? usage[rawLine] : null;
    const count = previous ? clampInt(previous.count, 0, IFE.MAX_USAGE_COUNT, 0) : 0;
    usage[rawLine] = {
      count: Math.min(IFE.MAX_USAGE_COUNT, count + 1),
      lastUsed: Number.isFinite(Number(now)) ? Math.trunc(Number(now)) : Date.now()
    };
    profile.usage = usage;
    return true;
  }

  IFE.bumpUsage = bumpUsage;

  function mergeUsage(primaryUsage, secondaryUsage, lines) {
    const merged = Object.assign({}, primaryUsage && typeof primaryUsage === 'object' ? primaryUsage : {});
    if (!secondaryUsage || typeof secondaryUsage !== 'object') return normalizeUsage(merged, lines);
    const keep = new Set(lines || []);
    for (const line of Object.keys(secondaryUsage)) {
      if (!keep.has(line)) continue;
      const next = secondaryUsage[line];
      const current = merged[line];
      if (!next || typeof next !== 'object') continue;
      if (!current || typeof current !== 'object') {
        merged[line] = next;
        continue;
      }
      merged[line] = {
        count: Math.max(clampInt(current.count, 0, IFE.MAX_USAGE_COUNT, 0), clampInt(next.count, 0, IFE.MAX_USAGE_COUNT, 0)),
        lastUsed: Math.max(Number(current.lastUsed) || 0, Number(next.lastUsed) || 0)
      };
    }
    return normalizeUsage(merged, lines);
  }

  IFE.mergeUsage = mergeUsage;

  IFE.normalizeProfiles = normalizeProfiles;

  function defaultLines(lang) {
    if (lang === 'tr') {
      return [
        'Merhaba! Size nasıl yardımcı olabilirim?',
        'Saygılarımla,',
        'Adresim: Örnek Mah. 123',
        '---',
        '$GeneratePassword,16$##Şifre oluştur',
        'Birinci hazır metin~~İkinci hazır metin'
      ];
    }
    return [
      'Hello! How can I help you?',
      'Best regards,',
      'My address: 123 Example Street',
      '---',
      '$GeneratePassword,16$##Generate password',
      'First prepared text~~Second prepared text'
    ];
  }

  function createProfile(lang, name) {
    const now = Date.now();
    return {
      id: randomId('p'),
      name: name || (lang === 'tr' ? 'Hazır metinler' : 'Prepared texts'),
      lines: defaultLines(lang),
      usage: {},
      createdAt: now,
      updatedAt: now
    };
  }

  IFE.createProfile = createProfile;

  function defaultProfiles(lang) {
    return [createProfile(lang)];
  }

  IFE.defaultProfiles = defaultProfiles;

  function createEmptyState(lang) {
    const profiles = defaultProfiles(lang);
    return {
      profiles,
      activeProfileId: profiles[0].id,
      settings: normalizeSettings({ uiLanguage: lang === 'tr' ? 'tr' : 'en' })
    };
  }

  IFE.createEmptyState = createEmptyState;

  function ensureState(profiles, activeProfileId, lang) {
    let list = normalizeProfiles(profiles || []);
    if (!list.length) list = defaultProfiles(lang);
    const active = list.some((p) => p.id === activeProfileId) ? activeProfileId : list[0].id;
    return { profiles: list, activeProfileId: active };
  }

  IFE.ensureState = ensureState;

  function parseLine(rawLine) {
    const line = String(rawLine == null ? '' : rawLine).replace(/\r/g, '');
    const trimmed = line.trim();
    if (!trimmed) return { type: 'empty' };
    if (trimmed.startsWith('---')) return { type: 'separator' };

    let value = line;
    let label = '';
    const hashAt = line.indexOf('##');
    if (hashAt !== -1) {
      value = line.slice(0, hashAt).replace(/\s+$/, '');
      label = line.slice(hashAt + 2).trim();
    }
    if (!value.trim()) return { type: 'empty' };

    const styles = [];
    for (const name of STYLE_NAMES) {
      if (line.indexOf('$' + name + '$') !== -1) styles.push(STYLE_CLASS[name]);
    }

    return {
      type: 'item',
      raw: line,
      value,
      label,
      styles,
      segments: value.split('~~'),
      hasPassword: value.indexOf('$GeneratePassword') !== -1,
      hasLastPassword: value.indexOf('$LastPassword') !== -1,
      hasClipboard: value.indexOf('$ClipboardText$') !== -1,
      hasOldText: value.indexOf('$OldText$') !== -1
    };
  }

  IFE.parseLine = parseLine;

  function stripMacros(text) {
    return String(text == null ? '' : text)
      .replace(MACRO_RE, '')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  }

  IFE.stripMacros = stripMacros;

  function menuLabel(item, t) {
    if (!item || item.type !== 'item') return '';
    if (item.label) {
      const explicit = stripMacros(item.label);
      if (explicit) return explicit;
    }
    const derived = stripMacros(item.value).replace(/@@/g, ' ↵ ').replace(/~~/g, ' | ');
    if (derived) return derived;
    if (item.hasPassword) return t('menuPasswordItem');
    if (item.hasLastPassword) return t('menuLastPasswordItem');
    if (item.hasClipboard) return t('menuClipboardItem');
    return item.value;
  }

  IFE.menuLabel = menuLabel;

  function splitParamTokens(params) {
    if (params == null) return [];
    const raw = String(params);
    if (!raw) return [];
    if (raw.charAt(0) === ',') return raw.slice(1).split(',');
    return raw.split(',');
  }

  function keywordText(text) {
    return String(text == null ? '' : text)
      .replace(/Comma/g, ',')
      .replace(/Dollar/g, '$');
  }

  function randomInt(max) {
    if (!Number.isFinite(max) || max <= 0) return 0;
    const limit = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    let value;
    do {
      try {
        (global.crypto || globalThis.crypto).getRandomValues(buf);
      } catch (_) {
        return Math.floor(Math.random() * max);
      }
      value = buf[0];
    } while (value >= limit);
    return value % max;
  }

  IFE.randomInt = randomInt;

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      const tmp = array[i];
      array[i] = array[j];
      array[j] = tmp;
    }
    return array;
  }

  IFE.shuffle = shuffle;

  function parsePasswordSpec(params, settings) {
    const base = normalizeSettings({ password: settings && settings.password }).password;
    const tokens = splitParamTokens(params);
    const counts = { U: 0, L: 0, N: 0, S: 0 };
    const include = { U: false, L: false, N: false, S: false };
    let typesSpecified = false;
    let length = null;
    let copy = false;
    let excludeSimilar = base.excludeSimilar;
    let specials = DEFAULT_SPECIALS;

    for (const token of tokens) {
      if (/^\d+$/.test(token)) {
        length = clampInt(token, 6, 128, null);
        continue;
      }

      let m = /^([ULN])(\d+)?$/.exec(token);
      if (m) {
        include[m[1]] = true;
        typesSpecified = true;
        if (m[2]) counts[m[1]] = clampInt(m[2], 0, 128, 0);
        continue;
      }

      if (token === 'C') {
        copy = true;
        continue;
      }
      if (token === 'X') {
        excludeSimilar = true;
        continue;
      }

      m = /^S(\d+)?(.*)$/.exec(token);
      if (m) {
        include.S = true;
        typesSpecified = true;
        if (m[1]) counts.S = clampInt(m[1], 0, 128, 0);
        if (m[2]) specials = keywordText(m[2]);
        continue;
      }

      // Unknown token: treat it as extra symbols.
      include.S = true;
      typesSpecified = true;
      specials += keywordText(token);
    }

    if (!typesSpecified) {
      include.U = base.upper;
      include.L = base.lower;
      include.N = base.digits;
      include.S = base.symbols;
    }
    if (!include.U && !include.L && !include.N && !include.S) include.L = true;

    const explicitCounts = Object.keys(counts).some((key) => counts[key] > 0);
    if (length == null) {
      length = explicitCounts ? counts.U + counts.L + counts.N + counts.S : base.length;
    }
    if (!length || length < 1) length = base.length || 12;

    return { include, counts, explicitCounts, length, copy, excludeSimilar, specials };
  }

  IFE.parsePasswordSpec = parsePasswordSpec;

  function charsets(excludeSimilar, specials) {
    return {
      U: excludeSimilar ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      L: excludeSimilar ? 'abcdefghijkmnpqrstuvwxyz' : 'abcdefghijklmnopqrstuvwxyz',
      N: excludeSimilar ? '23456789' : '0123456789',
      S: specials || DEFAULT_SPECIALS
    };
  }

  function passwordFromSpec(spec) {
    const sets = charsets(spec.excludeSimilar, spec.specials);
    const selected = Object.keys(spec.include).filter((key) => spec.include[key] && sets[key]);
    if (!selected.length) selected.push('L');

    const chars = [];
    for (const key of selected) {
      const count = spec.counts[key] || 0;
      if (count > 0) {
        for (let i = 0; i < count; i++) chars.push(sets[key].charAt(randomInt(sets[key].length)));
      } else if (!spec.explicitCounts) {
        chars.push(sets[key].charAt(randomInt(sets[key].length)));
      }
    }

    const union = selected.map((key) => sets[key]).join('');
    const target = Math.max(1, spec.length || 12);
    while (chars.length < target) chars.push(union.charAt(randomInt(union.length)));
    shuffle(chars);
    return chars.slice(0, target).join('');
  }

  IFE.passwordFromSpec = passwordFromSpec;

  function generatePasswordFromMacro(params, settings) {
    const spec = parsePasswordSpec(params, settings);
    return { password: passwordFromSpec(spec), copy: spec.copy };
  }

  IFE.generatePasswordFromMacro = generatePasswordFromMacro;

  function generatePassword(settings) {
    return passwordFromSpec(parsePasswordSpec('', settings));
  }

  IFE.generatePassword = generatePassword;

  function resolveMacros(text, ctx) {
    const context = ctx || {};
    return String(text == null ? '' : text).replace(MACRO_RE, function (whole, name, params) {
      switch (name) {
        case 'GeneratePassword': {
          const result = generatePasswordFromMacro(params, context.settings);
          context.generatedPassword = result.password;
          context.lastPassword = result.password;
          if (result.copy) context.copy = true;
          return result.password;
        }
        case 'LastPassword':
          return context.lastPassword == null ? '' : String(context.lastPassword);
        case 'OldText':
          return context.oldText == null ? '' : String(context.oldText);
        case 'ClipboardText':
          return context.clipboardText == null ? '' : String(context.clipboardText);
        case 'RandomText': {
          const options = splitParamTokens(params).map(keywordText);
          if (!options.length) return '';
          return options[randomInt(options.length)];
        }
        case 'Big':
        case 'Bold':
        case 'Red':
        case 'Green':
        case 'Blue':
          return '';
        default:
          return whole;
      }
    });
  }

  IFE.resolveMacros = resolveMacros;

  function resolveItem(item, ctx) {
    const context = ctx || {};
    context.generatedPassword = null;
    context.copy = false;
    const segments = item.segments.map((segment) => resolveMacros(segment, context).replace(/@@/g, '\n'));
    return {
      segments,
      copy: Boolean(context.copy),
      generatedPassword: context.generatedPassword || null
    };
  }

  IFE.resolveItem = resolveItem;

  function mergeProfiles(primary, secondary) {
    const map = new Map();
    for (const profile of normalizeProfiles(primary)) {
      if (map.size >= IFE.MAX_PROFILES) break;
      map.set(profile.id, profile);
    }
    for (const profile of normalizeProfiles(secondary)) {
      const existing = map.get(profile.id);
      if (!existing) {
        if (map.size < IFE.MAX_PROFILES) map.set(profile.id, profile);
      } else if ((profile.updatedAt || 0) > (existing.updatedAt || 0)) {
        profile.usage = mergeUsage(profile.usage, existing.usage, profile.lines);
        map.set(profile.id, profile);
      } else {
        existing.usage = mergeUsage(existing.usage, profile.usage, existing.lines);
      }
    }
    return Array.from(map.values());
  }

  IFE.mergeProfiles = mergeProfiles;

  function mergeStates(primary, secondary) {
    const first = primary || {};
    const second = secondary || {};
    const profiles = mergeProfiles(first.profiles || [], second.profiles || []);
    const ids = new Set(profiles.map((p) => p.id));
    let active = first.activeProfileId;
    if (!ids.has(active)) active = second.activeProfileId;
    if (!ids.has(active)) active = profiles[0] ? profiles[0].id : null;
    return { profiles, activeProfileId: active };
  }

  IFE.mergeStates = mergeStates;

  function estimateBytes(value) {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length;
    return unescape(encodeURIComponent(text)).length;
  }

  IFE.estimateBytes = estimateBytes;

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  IFE.formatBytes = formatBytes;

  function activeProfile(state) {
    if (!state || !Array.isArray(state.profiles)) return null;
    return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0] || null;
  }

  IFE.activeProfile = activeProfile;

  const DYNAMIC_MACRO_RE = /\$(?:GeneratePassword|LastPassword|OldText|ClipboardText|RandomText)\b/;
  const SEARCH_WORD_RE = /[\p{L}\p{N}]+/gu;

  // Case- and diacritic-insensitive search folding with Turkish I/İ/ı support.
  function foldSearch(value) {
    return String(value == null ? '' : value)
      .toLocaleLowerCase('tr')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ı/g, 'i');
  }

  IFE.foldSearch = foldSearch;

  /*
   * Returns inline completion candidates for the active profile.
   * Context: { value, caretStart, caretEnd, multiline, limit }
   */
  function suggestItems(rawProfile, rawContext) {
    const profile = rawProfile && typeof rawProfile === 'object' ? rawProfile : {};
    const context = rawContext && typeof rawContext === 'object' ? rawContext : {};
    const lines = Array.isArray(profile.lines) ? profile.lines : [];
    const usage = profile.usage && typeof profile.usage === 'object' ? profile.usage : {};
    const limit = clampInt(context.limit, 1, 20, 8);
    const multiline = context.multiline === true;
    const value = String(context.value == null ? '' : context.value);

    let caret = Number.isFinite(Number(context.caretStart)) ? Math.round(Number(context.caretStart)) : value.length;
    let caretEnd = Number.isFinite(Number(context.caretEnd)) ? Math.round(Number(context.caretEnd)) : caret;
    caret = Math.max(0, Math.min(value.length, caret));
    caretEnd = Math.max(caret, Math.min(value.length, caretEnd));

    const before = value.slice(0, caret);
    const trimmedBefore = before.trim();
    if (!trimmedBefore && !/[\p{L}\p{N}]$/u.test(before)) return [];
    // Keep trailing whitespace for prefix matching so a completed word closes the popup.
    const foldedBefore = foldSearch(before.replace(/^\s+/, ''));
    const trimStart = before.length - before.replace(/^\s+/, '').length;

    // Word immediately before the caret (only when the caret follows a word character).
    const tokenMatch = /([\p{L}\p{N}]+)$/u.exec(before);
    const token = tokenMatch ? foldSearch(tokenMatch[1]) : '';
    const tokenStart = tokenMatch ? caret - tokenMatch[1].length : caret;

    const rows = [];
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      if (typeof line !== 'string') continue;
      const item = parseLine(line);
      if (item.type !== 'item') continue;
      if (item.segments.length > 1) continue;
      if (item.hasPassword || item.hasLastPassword || item.hasClipboard || item.hasOldText) continue;
      if (DYNAMIC_MACRO_RE.test(item.value)) continue;

      let text = stripMacros(item.value);
      if (!text) continue;
      text = multiline ? text.replace(/@@/g, '\n') : text.replace(/\s*@@\s*/g, ' ');
      text = text.replace(/[ \t]{2,}/g, ' ').trim();
      if (!text) continue;

      const foldedText = foldSearch(text);
      let match = null;

      // Full-text prefix match: the field text (before the caret) is the start of the snippet.
      if (trimmedBefore && foldedText.length > foldedBefore.length && foldedText.startsWith(foldedBefore)) {
        match = {
          rank: 0,
          rangeStart: trimStart,
          rangeEnd: caretEnd,
          matchStart: 0,
          matchEnd: foldedBefore.length
        };
      } else if (token) {
        // Word-prefix match: the word being typed is the start of any word in the snippet.
        SEARCH_WORD_RE.lastIndex = 0;
        let wordMatch;
        while ((wordMatch = SEARCH_WORD_RE.exec(foldedText))) {
          if (wordMatch[0].length > token.length && wordMatch[0].startsWith(token)) {
            match = {
              rank: 1,
              rangeStart: tokenStart,
              rangeEnd: caretEnd,
              matchStart: wordMatch.index,
              matchEnd: wordMatch.index + token.length
            };
            break;
          }
        }
      }

      if (!match) continue;
      const stat = usage[line] && typeof usage[line] === 'object' ? usage[line] : null;
      rows.push({
        index,
        line,
        text,
        rank: match.rank,
        rangeStart: match.rangeStart,
        rangeEnd: match.rangeEnd,
        matchStart: match.matchStart,
        matchEnd: match.matchEnd,
        count: stat ? clampInt(stat.count, 0, IFE.MAX_USAGE_COUNT, 0) : 0,
        lastUsed: stat && Number.isFinite(Number(stat.lastUsed)) ? Math.max(0, Math.trunc(Number(stat.lastUsed))) : 0
      });
    }

    rows.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      if (a.rank !== b.rank) return a.rank - b.rank;
      if (b.lastUsed !== a.lastUsed) return b.lastUsed - a.lastUsed;
      return a.index - b.index;
    });

    const out = [];
    const seen = new Set();
    for (const row of rows) {
      const key = foldSearch(row.text);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(row);
      if (out.length >= limit) break;
    }
    return out;
  }

  IFE.suggestItems = suggestItems;

  // Allow unit tests and Node tooling to import the same module.
  if (typeof module !== 'undefined' && module.exports) module.exports = IFE;
})(typeof globalThis !== 'undefined' ? globalThis : this);
