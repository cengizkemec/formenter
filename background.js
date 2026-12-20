/*
 * Formenter — background event page
 * Owns storage, Firefox Sync, context menus and browser commands.
 */
'use strict';

const IFE = globalThis.IFE;

const LOCAL_KEYS = ['profiles', 'activeProfileId', 'settings', 'schemaVersion'];
const SYNC_PROFILE_PREFIX = 'p.';
const SYNC_ACTIVE_KEY = 'activeProfileId';
const SYNC_SCHEMA_KEY = 'schemaVersion';

const MENU_PARENT = 'formenter-parent';
const MENU_OPEN = 'formenter-open';
const MENU_SAVE = 'formenter-save';
const MENU_PASSWORD = 'formenter-password';
const MENU_OPTIONS = 'formenter-options';

let initPromise = null;

browser.runtime.onInstalled.addListener(function () {
  ensureInitialized()
    .then(function () {
      return rebuildContextMenus();
    })
    .catch(function (error) {
      console.error('Formenter install setup failed', error);
    });
});

browser.runtime.onStartup.addListener(function () {
  ensureInitialized()
    .then(function () {
      return rebuildContextMenus();
    })
    .catch(function (error) {
      console.error('Formenter startup setup failed', error);
    });
});

browser.runtime.onMessage.addListener(function (message, sender) {
  if (!message || typeof message.type !== 'string') return;
  if (!isAllowedMessage(message.type)) return;

  return handleMessage(message, sender).catch(function (error) {
    console.error('Formenter message failed', message.type, error);
    return { ok: false, error: String((error && error.message) || error) };
  });
});

browser.contextMenus.onClicked.addListener(function (info, tab) {
  if (!tab || typeof tab.id !== 'number') return;

  if (info.menuItemId === MENU_OPTIONS) {
    browser.runtime.openOptionsPage();
    return;
  }

  let type = null;
  if (info.menuItemId === MENU_OPEN) type = 'ui:open-menu';
  if (info.menuItemId === MENU_SAVE) type = 'ui:save-field';
  if (info.menuItemId === MENU_PASSWORD) type = 'ui:insert-password';
  if (!type) return;

  browser.tabs
    .sendMessage(tab.id, { type: type }, { frameId: info.frameId || 0 })
    .catch(function () {});
});

browser.commands.onCommand.addListener(async function (command) {
  const type = command === 'open-menu' ? 'ui:open-menu' : command === 'save-field' ? 'ui:save-field' : null;
  if (!type) return;

  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const tab = tabs && tabs[0];
    if (!tab || typeof tab.id !== 'number') return;
    await browser.tabs.sendMessage(tab.id, { type: type });
  } catch (_) {}
});

function isAllowedMessage(type) {
  return (
    type === 'state:get' ||
    type === 'state:reset' ||
    type === 'profiles:save' ||
    type === 'profile:setActive' ||
    type === 'settings:update' ||
    type === 'line:add' ||
    type === 'item:used' ||
    type === 'options:open'
  );
}

async function handleMessage(message) {
  switch (message.type) {
    case 'state:get':
      return { ok: true, state: await getState() };

    case 'profiles:save':
      return saveProfilesMessage(message);

    case 'profile:setActive':
      return setActiveProfile(message.id);

    case 'settings:update':
      return updateSettings(message.patch);

    case 'line:add':
      return addLine(message.text, message.position);

    case 'item:used':
      return recordItemUsage(message.raw);

    case 'state:reset':
      return resetAll();

    case 'options:open':
      browser.runtime.openOptionsPage();
      return { ok: true };

    default:
      return { ok: false, error: 'unknown' };
  }
}

async function ensureInitialized() {
  if (initPromise) return initPromise;

  initPromise = (async function () {
    const data = await browser.storage.local.get(LOCAL_KEYS);
    const settings = IFE.normalizeSettings(data.settings);
    let profiles = IFE.normalizeProfiles(data.profiles);
    let active = data.activeProfileId;

    if (!profiles.length) {
      const language = IFE.resolveLanguage(settings.uiLanguage);
      const defaults = IFE.createEmptyState(language);
      profiles = defaults.profiles;
      active = defaults.activeProfileId;
    }

    const state = IFE.ensureState(profiles, active, IFE.resolveLanguage(settings.uiLanguage));
    const needsWrite =
      !Array.isArray(data.profiles) ||
      data.profiles.length !== state.profiles.length ||
      data.activeProfileId !== state.activeProfileId ||
      data.settings == null ||
      data.schemaVersion !== IFE.SCHEMA_VERSION;

    if (needsWrite) {
      await browser.storage.local.set({
        profiles: state.profiles,
        activeProfileId: state.activeProfileId,
        settings: settings,
        schemaVersion: IFE.SCHEMA_VERSION
      });
    }

    if (settings.syncEnabled) {
      try {
        const synced = await readSyncState();
        if (!synced.profiles.length) {
          await writeSyncState(state.profiles, state.activeProfileId);
        }
      } catch (error) {
        console.warn('Formenter: Firefox Sync is not available', error);
      }
    }

    return state;
  })();

  try {
    return await initPromise;
  } catch (error) {
    initPromise = null;
    throw error;
  }
}

async function readLocalSettings() {
  const data = await browser.storage.local.get('settings');
  return IFE.normalizeSettings(data.settings);
}

async function getState() {
  await ensureInitialized();
  const local = await browser.storage.local.get(LOCAL_KEYS);
  const settings = IFE.normalizeSettings(local.settings);
  let profiles = IFE.normalizeProfiles(local.profiles);
  let active = local.activeProfileId;
  let syncError = false;

  if (settings.syncEnabled) {
    try {
      const synced = await readSyncState();
      if (synced.profiles.length) {
        profiles = synced.profiles;
        active = synced.activeProfileId || active;
      }
    } catch (error) {
      syncError = true;
      console.warn('Formenter: could not read Firefox Sync data', error);
    }
  }

  const state = IFE.ensureState(profiles, active, IFE.resolveLanguage(settings.uiLanguage));
  return {
    profiles: state.profiles,
    activeProfileId: state.activeProfileId,
    settings: settings,
    syncError: syncError
  };
}

async function saveProfilesMessage(message) {
  const profiles = IFE.normalizeProfiles(message.profiles);
  if (!profiles.length) return { ok: false, error: 'empty' };

  const state = IFE.ensureState(profiles, message.activeProfileId, IFE.resolveLanguage((await readLocalSettings()).uiLanguage));
  const syncError = await persist(state.profiles, state.activeProfileId);
  return { ok: true, syncError: syncError, state: await getState() };
}

async function persist(profiles, activeProfileId) {
  await browser.storage.local.set({
    profiles: profiles,
    activeProfileId: activeProfileId,
    schemaVersion: IFE.SCHEMA_VERSION
  });

  const settings = await readLocalSettings();
  if (!settings.syncEnabled) return false;

  try {
    await writeSyncState(profiles, activeProfileId);
    return false;
  } catch (error) {
    console.warn('Formenter: could not write Firefox Sync data', error);
    return true;
  }
}

async function setActiveProfile(id) {
  const state = await getState();
  const exists = state.profiles.some(function (profile) {
    return profile.id === id;
  });
  if (!exists) return { ok: false, error: 'unknown-profile' };

  await browser.storage.local.set({ activeProfileId: id });

  if (state.settings.syncEnabled) {
    try {
      await browser.storage.sync.set({ [SYNC_ACTIVE_KEY]: id });
    } catch (error) {
      console.warn('Formenter: could not sync active profile', error);
    }
  }

  return { ok: true, state: await getState() };
}

async function updateSettings(patch) {
  if (!patch || typeof patch !== 'object') return { ok: false, error: 'invalid' };

  const local = await browser.storage.local.get(LOCAL_KEYS);
  const previous = IFE.normalizeSettings(local.settings);
  const candidate = IFE.normalizeSettings(
    Object.assign({}, previous, patch, {
      password: Object.assign({}, previous.password, patch.password || {})
    })
  );

  const syncChanging = candidate.syncEnabled !== previous.syncEnabled;
  let profiles = IFE.normalizeProfiles(local.profiles);
  let active = local.activeProfileId;

  if (syncChanging) {
    if (candidate.syncEnabled) {
      try {
        const synced = await readSyncState();
        const merged = IFE.mergeStates(
          { profiles: profiles, activeProfileId: active },
          synced
        );
        const state = IFE.ensureState(merged.profiles, merged.activeProfileId, IFE.resolveLanguage(candidate.uiLanguage));
        profiles = state.profiles;
        active = state.activeProfileId;

        await writeSyncState(profiles, active);
        await browser.storage.local.set({
          profiles: profiles,
          activeProfileId: active,
          schemaVersion: IFE.SCHEMA_VERSION
        });
      } catch (error) {
        console.error('Formenter: could not enable sync', error);
        return { ok: false, error: 'sync-unavailable' };
      }
    } else {
      try {
        const synced = await readSyncState();
        if (synced.profiles.length) {
          const state = IFE.ensureState(synced.profiles, synced.activeProfileId, IFE.resolveLanguage(candidate.uiLanguage));
          profiles = state.profiles;
          active = state.activeProfileId;
          await browser.storage.local.set({
            profiles: profiles,
            activeProfileId: active,
            schemaVersion: IFE.SCHEMA_VERSION
          });
        }
      } catch (error) {
        console.warn('Formenter: could not read sync while disabling', error);
      }
    }
  }

  const state = IFE.ensureState(profiles, active, IFE.resolveLanguage(candidate.uiLanguage));
  await browser.storage.local.set({
    settings: candidate,
    profiles: state.profiles,
    activeProfileId: state.activeProfileId,
    schemaVersion: IFE.SCHEMA_VERSION
  });

  const sitesChanged =
    candidate.siteAccess !== previous.siteAccess || candidate.sites.join('\n') !== previous.sites.join('\n');
  if (candidate.uiLanguage !== previous.uiLanguage || sitesChanged) {
    await rebuildContextMenus(candidate);
  }

  return { ok: true, state: await getState() };
}

async function addLine(text, position) {
  const value = String(text == null ? '' : text).replace(/\r/g, '').slice(0, IFE.MAX_LINE_LENGTH);
  if (!value.trim()) return { ok: false, error: 'empty' };

  const state = await getState();
  const active = IFE.activeProfile(state);
  if (!active) return { ok: false, error: 'no-profile' };

  const lines = active.lines.slice();
  if (position === 'top') lines.unshift(value);
  else lines.push(value);
  active.lines = lines.slice(0, IFE.MAX_LINES);
  active.updatedAt = Date.now();

  const syncError = await persist(state.profiles, state.activeProfileId);
  return { ok: true, syncError: syncError, state: await getState() };
}

async function recordItemUsage(raw) {
  const line = String(raw == null ? '' : raw).replace(/\r/g, '').slice(0, IFE.MAX_LINE_LENGTH);
  if (!line.trim()) return { ok: false, error: 'empty' };

  const state = await getState();
  const active = IFE.activeProfile(state);
  if (!active) return { ok: false, error: 'no-profile' };
  if (!IFE.bumpUsage(active, line)) return { ok: true, state: await getState() };

  const syncError = await persist(state.profiles, state.activeProfileId);
  return { ok: true, syncError: syncError, state: await getState() };
}

async function resetAll() {
  const current = await readLocalSettings();
  const language = IFE.resolveLanguage(current.uiLanguage);
  const defaults = IFE.createEmptyState(language);
  const settings = IFE.normalizeSettings(
    Object.assign({}, IFE.DEFAULT_SETTINGS, {
      uiLanguage: current.uiLanguage,
      enabled: true,
      syncEnabled: false
    })
  );

  try {
    await browser.storage.sync.clear();
  } catch (error) {
    console.warn('Formenter: could not clear Firefox Sync data', error);
  }

  await browser.storage.local.set({
    profiles: defaults.profiles,
    activeProfileId: defaults.activeProfileId,
    settings: settings,
    schemaVersion: IFE.SCHEMA_VERSION
  });

  await rebuildContextMenus(settings);
  return { ok: true, state: await getState() };
}

async function readSyncState() {
  const data = await browser.storage.sync.get(null);
  const profiles = [];

  for (const key of Object.keys(data)) {
    if (key.indexOf(SYNC_PROFILE_PREFIX) !== 0) continue;
    const normalized = IFE.normalizeProfiles([data[key]]);
    if (normalized.length) profiles.push(normalized[0]);
  }

  // Migration path for an early single-key format.
  if (!profiles.length && Array.isArray(data.profiles)) {
    const legacy = IFE.normalizeProfiles(data.profiles);
    if (legacy.length) {
      return {
        profiles: legacy,
        activeProfileId: data.activeProfileId || legacy[0].id
      };
    }
  }

  return {
    profiles: IFE.normalizeProfiles(profiles),
    activeProfileId: data[SYNC_ACTIVE_KEY] || null
  };
}

async function writeSyncState(profiles, activeProfileId) {
  if (typeof browser.storage.sync === 'undefined') throw new Error('sync-unavailable');

  let total = 0;
  for (const profile of profiles) {
    const size = IFE.estimateBytes(profile);
    if (size > IFE.SYNC_PROFILE_LIMIT) throw new Error('profile-too-large');
    total += size;
  }
  if (total > IFE.SYNC_TOTAL_LIMIT) throw new Error('sync-quota');

  const existing = await browser.storage.sync.get(null);
  const stale = Object.keys(existing).filter(function (key) {
    if (key.indexOf(SYNC_PROFILE_PREFIX) !== 0) return false;
    const id = key.slice(SYNC_PROFILE_PREFIX.length);
    return !profiles.some(function (profile) {
      return profile.id === id;
    });
  });
  if (stale.length) await browser.storage.sync.remove(stale);

  const payload = {
    [SYNC_ACTIVE_KEY]: activeProfileId,
    [SYNC_SCHEMA_KEY]: IFE.SCHEMA_VERSION
  };
  for (const profile of profiles) {
    const entry = {
      id: profile.id,
      name: profile.name,
      lines: profile.lines,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt
    };
    if (profile.usage && Object.keys(profile.usage).length) entry.usage = profile.usage;
    payload[SYNC_PROFILE_PREFIX + profile.id] = entry;
  }
  await browser.storage.sync.set(payload);
}

async function rebuildContextMenus(settings) {
  let current = settings;
  if (!current) current = await readLocalSettings();
  const t = IFE.makeT(IFE.resolveLanguage(current.uiLanguage));

  try {
    await browser.contextMenus.removeAll();
  } catch (_) {}

  const urlPatterns = current.siteAccess === 'allowlist' ? IFE.sitePatterns(current) : null;
  if (urlPatterns && !urlPatterns.length) return;

  const create = function (properties) {
    if (urlPatterns) properties.documentUrlPatterns = urlPatterns;
    browser.contextMenus.create(properties);
  };

  create({
    id: MENU_PARENT,
    title: 'Formenter',
    contexts: ['editable']
  });
  create({
    id: MENU_OPEN,
    parentId: MENU_PARENT,
    title: t('ctxOpenMenu'),
    contexts: ['editable']
  });
  create({
    id: MENU_SAVE,
    parentId: MENU_PARENT,
    title: t('ctxSaveField'),
    contexts: ['editable']
  });
  create({
    id: MENU_PASSWORD,
    parentId: MENU_PARENT,
    title: t('ctxInsertPassword'),
    contexts: ['editable']
  });
  create({
    id: MENU_OPTIONS,
    parentId: MENU_PARENT,
    type: 'normal',
    title: t('ctxOptions'),
    contexts: ['editable']
  });
}
