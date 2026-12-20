/*
 * Formenter — options page
 */
(function () {
  'use strict';

  const IFE = globalThis.IFE;
  const $ = function (id) {
    return document.getElementById(id);
  };

  const els = {
    languageSelect: $('languageSelect'),
    enabledToggle: $('enabledToggle'),
    suggestToggle: $('suggestToggle'),
    syncToggle: $('syncToggle'),
    newProfile: $('newProfile'),
    profileList: $('profileList'),
    maxProfilesNote: $('maxProfilesNote'),
    siteAccess: $('siteAccess'),
    siteAccessList: $('siteAccessList'),
    siteList: $('siteList'),
    siteEmpty: $('siteEmpty'),
    siteForm: $('siteForm'),
    siteInput: $('siteInput'),
    storageText: $('storageText'),
    storageBar: $('storageBar'),
    storageWarning: $('storageWarning'),
    exportBtn: $('exportBtn'),
    importBtn: $('importBtn'),
    importFile: $('importFile'),
    importMerge: $('importMerge'),
    resetBtn: $('resetBtn'),
    versionText: $('versionText'),
    profileName: $('profileName'),
    activeBadge: $('activeBadge'),
    makeActive: $('makeActive'),
    deleteProfile: $('deleteProfile'),
    itemCount: $('itemCount'),
    charCount: $('charCount'),
    saveStatus: $('saveStatus'),
    profileLines: $('profileLines'),
    selectHint: $('selectHint'),
    previewList: $('previewList'),
    previewEmpty: $('previewEmpty'),
    previewMore: $('previewMore'),
    pwLength: $('pwLength'),
    pwUpper: $('pwUpper'),
    pwLower: $('pwLower'),
    pwDigits: $('pwDigits'),
    pwSymbols: $('pwSymbols'),
    pwSimilar: $('pwSimilar'),
    pwGenerate: $('pwGenerate'),
    pwOutput: $('pwOutput'),
    toast: $('toast')
  };

  const app = {
    state: null,
    settings: IFE.normalizeSettings(),
    lang: 'en',
    t: IFE.makeT('en'),
    selectedId: null,
    dirty: false,
    saveTimer: 0,
    previewTimer: 0,
    toastTimer: 0,
    saveChain: Promise.resolve(),
    lastResponse: null
  };

  init();

  async function init() {
    bindEvents();

    try {
      const response = await sendMessage({ type: 'state:get' });
      if (!response || !response.ok) throw new Error('state');
      adoptState(response.state, { keepSelection: false });
      app.t = IFE.makeT(app.lang);
      applyStaticI18n();
      applyControls();
      renderProfileList();
      loadSelectedProfile();
      renderStorage();
      setSaveStatus('saved');
    } catch (error) {
      console.error(error);
      showToast(IFE.makeT('en')('menuError'));
      els.profileLines.disabled = true;
      els.profileName.disabled = true;
      els.selectHint.classList.remove('hidden');
    }
  }

  function bindEvents() {
    els.languageSelect.addEventListener('change', onLanguageChange);
    els.enabledToggle.addEventListener('change', onEnabledChange);
    els.suggestToggle.addEventListener('change', onSuggestionsChange);
    els.syncToggle.addEventListener('change', onSyncChange);
    els.siteAccess.addEventListener('change', onSiteAccessChange);
    els.siteForm.addEventListener('submit', onAddSite);
    els.newProfile.addEventListener('click', onCreateProfile);
    els.deleteProfile.addEventListener('click', onDeleteProfile);
    els.makeActive.addEventListener('click', onMakeActive);
    els.profileName.addEventListener('input', onProfileEdited);
    els.profileName.addEventListener('blur', onProfileNameBlur);
    els.profileLines.addEventListener('input', onProfileEdited);
    els.profileLines.addEventListener('blur', function () {
      flushSave();
    });
    els.exportBtn.addEventListener('click', onExport);
    els.importBtn.addEventListener('click', function () {
      els.importFile.click();
    });
    els.importFile.addEventListener('change', onImportFile);
    els.resetBtn.addEventListener('click', onReset);

    els.pwLength.addEventListener('change', onPasswordSettingsChanged);
    els.pwUpper.addEventListener('change', onPasswordSettingsChanged);
    els.pwLower.addEventListener('change', onPasswordSettingsChanged);
    els.pwDigits.addEventListener('change', onPasswordSettingsChanged);
    els.pwSymbols.addEventListener('change', onPasswordSettingsChanged);
    els.pwSimilar.addEventListener('change', onPasswordSettingsChanged);
    els.pwGenerate.addEventListener('click', onGeneratePassword);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && app.dirty) flushSave();
    });
    window.addEventListener('pagehide', function () {
      if (app.dirty) flushSave();
    });
  }

  function adoptState(state, options) {
    const normalizedProfiles = IFE.normalizeProfiles(state.profiles);
    const active = normalizedProfiles.some(function (profile) {
      return profile.id === state.activeProfileId;
    })
      ? state.activeProfileId
      : normalizedProfiles[0]
        ? normalizedProfiles[0].id
        : null;

    app.state = { profiles: normalizedProfiles, activeProfileId: active };
    app.settings = IFE.normalizeSettings(state.settings);
    app.lang = IFE.resolveLanguage(app.settings.uiLanguage);
    app.t = IFE.makeT(app.lang);

    if (options && options.keepSelection && normalizedProfiles.some(function (profile) {
      return profile.id === app.selectedId;
    })) {
      return;
    }
    app.selectedId = active || (normalizedProfiles[0] ? normalizedProfiles[0].id : null);
  }

  function applyStaticI18n() {
    document.documentElement.lang = app.lang;
    document.title = app.t('optionsTitle');

    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      node.textContent = app.t(node.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (node) {
      node.setAttribute('placeholder', app.t(node.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (node) {
      node.setAttribute('title', app.t(node.getAttribute('data-i18n-title')));
    });

    els.newProfile.setAttribute('aria-label', app.t('newProfile'));
    els.versionText.textContent = app.t('versionLabel', { version: IFE.VERSION });
    els.maxProfilesNote.textContent = app.t('maxProfiles', { n: IFE.MAX_PROFILES });
  }

  function applyControls() {
    els.languageSelect.value = app.settings.uiLanguage;
    els.enabledToggle.checked = app.settings.enabled;
    els.suggestToggle.checked = app.settings.suggestionsEnabled;
    els.syncToggle.checked = app.settings.syncEnabled;
    els.siteAccess.value = app.settings.siteAccess;
    els.siteInput.setAttribute('aria-label', app.t('sitesAddLabel'));
    renderSites();

    const pw = app.settings.password;
    els.pwLength.value = String(pw.length);
    els.pwUpper.checked = pw.upper;
    els.pwLower.checked = pw.lower;
    els.pwDigits.checked = pw.digits;
    els.pwSymbols.checked = pw.symbols;
    els.pwSimilar.checked = pw.excludeSimilar;
  }

  function renderProfileList() {
    els.profileList.textContent = '';
    if (!app.state) return;

    for (const profile of app.state.profiles) {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.profileId = profile.id;
      button.className = profile.id === app.selectedId ? 'selected' : '';
      if (profile.id === app.state.activeProfileId) button.classList.add('active');
      button.setAttribute('aria-current', profile.id === app.selectedId ? 'true' : 'false');

      const dot = document.createElement('span');
      dot.className = 'dot';
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = profile.name || app.t('untitledProfile');
      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = app.t('itemCount', { n: countItems(profile.lines) });
      const check = document.createElement('span');
      check.className = 'check';
      check.textContent = profile.id === app.state.activeProfileId ? '✓' : '';
      check.setAttribute('aria-hidden', 'true');

      button.append(dot, name, count, check);
      button.addEventListener('click', function () {
        selectProfile(profile.id);
      });
      li.appendChild(button);
      els.profileList.appendChild(li);
    }

    els.newProfile.disabled = app.state.profiles.length >= IFE.MAX_PROFILES;
    els.maxProfilesNote.classList.toggle('hidden', app.state.profiles.length < IFE.MAX_PROFILES);
    els.maxProfilesNote.textContent = app.t('maxProfiles', { n: IFE.MAX_PROFILES });
  }

  function renderSites() {
    els.siteList.textContent = '';
    const allowlist = app.settings.siteAccess === 'allowlist';
    els.siteAccessList.classList.toggle('hidden', !allowlist);
    if (!allowlist) return;

    const sites = app.settings.sites;
    els.siteEmpty.classList.toggle('hidden', sites.length > 0);

    for (const site of sites) {
      const li = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = site;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn danger';
      remove.textContent = app.t('sitesRemoveButton');
      remove.title = app.t('sitesRemove', { site: site });
      remove.setAttribute('aria-label', remove.title);
      remove.addEventListener('click', function () {
        onRemoveSite(site);
      });
      li.append(code, remove);
      els.siteList.appendChild(li);
    }
  }

  async function selectProfile(id) {
    if (!app.state || id === app.selectedId) return;
    if (app.dirty) await flushSave();
    app.selectedId = id;
    renderProfileList();
    loadSelectedProfile();
  }

  function loadSelectedProfile() {
    const profile = selectedProfile();
    if (!profile) {
      els.profileName.value = '';
      els.profileLines.value = '';
      els.profileName.disabled = true;
      els.profileLines.disabled = true;
      els.selectHint.classList.remove('hidden');
      els.activeBadge.classList.add('hidden');
      els.makeActive.disabled = true;
      els.deleteProfile.disabled = true;
      return;
    }

    els.profileName.disabled = false;
    els.profileLines.disabled = false;
    els.profileName.value = profile.name;
    els.profileLines.value = profile.lines.join('\n');
    els.selectHint.classList.add('hidden');

    const isActive = profile.id === app.state.activeProfileId;
    els.activeBadge.classList.toggle('hidden', !isActive);
    els.makeActive.disabled = isActive;
    els.deleteProfile.disabled = app.state.profiles.length <= 1;
    els.activeBadge.textContent = app.t('activeBadge');

    updateCounts();
    renderPreview();
  }

  function selectedProfile() {
    if (!app.state) return null;
    return (
      app.state.profiles.find(function (profile) {
        return profile.id === app.selectedId;
      }) || null
    );
  }

  function onProfileEdited() {
    const profile = selectedProfile();
    if (!profile) return;

    profile.name = els.profileName.value;
    profile.lines = els.profileLines.value.replace(/\r/g, '').split('\n');
    profile.updatedAt = Date.now();

    updateCounts();
    schedulePreview();
    updateListEntry(profile);
    markDirty();
  }

  function onProfileNameBlur() {
    const profile = selectedProfile();
    if (!profile) return;
    if (!profile.name.trim()) {
      profile.name = app.t('untitledProfile');
      els.profileName.value = profile.name;
      profile.updatedAt = Date.now();
      updateListEntry(profile);
      markDirty();
    }
  }

  function updateListEntry(profile) {
    const buttons = els.profileList.querySelectorAll('button[data-profile-id]');
    for (const button of buttons) {
      if (button.dataset.profileId !== profile.id) continue;
      const name = button.querySelector('.name');
      const count = button.querySelector('.count');
      if (name) name.textContent = profile.name || app.t('untitledProfile');
      if (count) count.textContent = app.t('itemCount', { n: countItems(profile.lines) });
      return;
    }
  }

  function updateCounts() {
    const value = els.profileLines.value;
    const items = countItems(value.split('\n'));
    els.itemCount.textContent = app.t('itemCount', { n: items });
    els.charCount.textContent = app.t('charCount', { n: value.length });
  }

  function countItems(lines) {
    return (lines || []).filter(function (line) {
      return String(line).trim().length > 0 && !String(line).trim().startsWith('---');
    }).length;
  }

  function schedulePreview() {
    clearTimeout(app.previewTimer);
    app.previewTimer = setTimeout(renderPreview, 120);
  }

  function renderPreview() {
    const value = els.profileLines.value;
    const parsed = value.split('\n').map(IFE.parseLine);
    const items = parsed.filter(function (item) {
      return item.type === 'item';
    });

    els.previewList.textContent = '';
    els.previewEmpty.classList.toggle('hidden', items.length > 0);
    els.previewMore.classList.toggle('hidden', items.length <= 12);
    if (items.length > 12) {
      els.previewMore.textContent = app.t('previewMore', { n: items.length - 12 });
    }

    let shown = 0;
    let lastWasSeparator = true;

    for (const item of parsed) {
      if (item.type === 'separator') {
        if (!lastWasSeparator && shown < 12) {
          const sep = document.createElement('li');
          sep.className = 'preview-sep';
          sep.setAttribute('role', 'separator');
          els.previewList.appendChild(sep);
        }
        lastWasSeparator = true;
        continue;
      }
      if (item.type !== 'item' || shown >= 12) continue;

      lastWasSeparator = false;
      shown++;

      const li = document.createElement('li');
      li.className = 'item' + (item.styles.length ? ' ' + item.styles.join(' ') : '');
      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = IFE.menuLabel(item, app.t);
      li.appendChild(label);

      if (item.segments.length > 1) {
        const meta = document.createElement('span');
        meta.className = 'meta';
        meta.textContent = app.t('menuFieldsMeta', { n: item.segments.length });
        li.appendChild(meta);
      }
      els.previewList.appendChild(li);
    }
  }

  function markDirty() {
    app.dirty = true;
    setSaveStatus('unsaved');
    clearTimeout(app.saveTimer);
    app.saveTimer = setTimeout(flushSave, 500);
  }

  function flushSave() {
    clearTimeout(app.saveTimer);
    if (!app.dirty || !app.state) return app.saveChain;

    const payload = IFE.clone(app.state.profiles);
    const active = app.state.activeProfileId;
    app.dirty = false;
    setSaveStatus('saving');

    app.saveChain = app.saveChain
      .then(function () {
        return sendMessage({
          type: 'profiles:save',
          profiles: payload,
          activeProfileId: active
        });
      })
      .then(function (response) {
        app.lastResponse = response;
        if (!response || !response.ok) {
          app.dirty = true;
          setSaveStatus('error');
          showToast(app.t('saveStatusError'));
          return;
        }
        if (app.dirty) setSaveStatus('unsaved');
        else setSaveStatus('saved');
        renderStorage();
      })
      .catch(function (error) {
        console.error(error);
        app.dirty = true;
        setSaveStatus('error');
        showToast(app.t('saveStatusError'));
      });

    return app.saveChain;
  }

  function setSaveStatus(status) {
    const keys = {
      saved: 'saveStatusSaved',
      saving: 'saveStatusSaving',
      error: 'saveStatusError',
      unsaved: 'saveStatusUnsaved'
    };
    els.saveStatus.textContent = app.t(keys[status] || 'saveStatusSaved');
    els.saveStatus.dataset.state = status;
  }

  async function onCreateProfile() {
    if (!app.state || app.state.profiles.length >= IFE.MAX_PROFILES) {
      showToast(app.t('maxProfiles', { n: IFE.MAX_PROFILES }));
      return;
    }
    if (app.dirty) await flushSave();

    const profile = {
      id: IFE.newId('p'),
      name: app.t('profileDefaultName', { n: app.state.profiles.length + 1 }),
      lines: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    app.state.profiles.push(profile);
    app.state.activeProfileId = profile.id;
    app.selectedId = profile.id;
    markDirty();
    await flushSave();
    renderProfileList();
    loadSelectedProfile();
    renderStorage();
    els.profileName.focus();
    els.profileName.select();
  }

  async function onDeleteProfile() {
    const profile = selectedProfile();
    if (!profile || app.state.profiles.length <= 1) return;
    if (!window.confirm(app.t('deleteConfirm', { name: profile.name || app.t('untitledProfile') }))) return;
    if (app.dirty) await flushSave();

    const index = app.state.profiles.findIndex(function (item) {
      return item.id === profile.id;
    });
    app.state.profiles.splice(index, 1);

    if (app.state.activeProfileId === profile.id) {
      app.state.activeProfileId = app.state.profiles[0].id;
    }
    app.selectedId = app.state.profiles[Math.min(index, app.state.profiles.length - 1)].id;

    markDirty();
    await flushSave();
    renderProfileList();
    loadSelectedProfile();
    renderStorage();
  }

  async function onMakeActive() {
    const profile = selectedProfile();
    if (!profile) return;
    const response = await sendMessage({ type: 'profile:setActive', id: profile.id });
    if (!response || !response.ok) {
      showToast(app.t('toastError'));
      return;
    }
    app.state.activeProfileId = profile.id;
    renderProfileList();
    loadSelectedProfile();
  }

  async function onLanguageChange() {
    const next = els.languageSelect.value;
    if (next === app.settings.uiLanguage) return;

    await flushSave();
    const response = await sendMessage({ type: 'settings:update', patch: { uiLanguage: next } });
    if (!response || !response.ok) {
      els.languageSelect.value = app.settings.uiLanguage;
      showToast(app.t('toastError'));
      return;
    }
    window.location.reload();
  }

  async function onEnabledChange() {
    const desired = els.enabledToggle.checked;
    const response = await sendMessage({ type: 'settings:update', patch: { enabled: desired } });
    if (!response || !response.ok) {
      els.enabledToggle.checked = !desired;
      showToast(app.t('toastError'));
      return;
    }
    app.settings = IFE.normalizeSettings(response.state.settings);
  }

  async function onSuggestionsChange() {
    const desired = els.suggestToggle.checked;
    const response = await sendMessage({ type: 'settings:update', patch: { suggestionsEnabled: desired } });
    if (!response || !response.ok) {
      els.suggestToggle.checked = !desired;
      showToast(app.t('toastError'));
      return;
    }
    app.settings = IFE.normalizeSettings(response.state.settings);
  }

  async function onSyncChange() {
    const desired = els.syncToggle.checked;
    els.syncToggle.disabled = true;

    await flushSave();
    const response = await sendMessage({ type: 'settings:update', patch: { syncEnabled: desired } });
    els.syncToggle.disabled = false;

    if (!response || !response.ok) {
      els.syncToggle.checked = !desired;
      showToast(app.t('syncError'));
      return;
    }

    adoptState(response.state, { keepSelection: true });
    applyControls();
    applyStaticI18n();
    renderProfileList();
    loadSelectedProfile();
    renderStorage();
    showToast(desired ? app.t('syncEnabledToast') : app.t('syncDisabledToast'));
  }

  async function onSiteAccessChange() {
    const next = els.siteAccess.value === 'allowlist' ? 'allowlist' : 'all';
    if (next === app.settings.siteAccess) return;

    const ok = await updateSettings({ siteAccess: next });
    if (!ok) {
      els.siteAccess.value = app.settings.siteAccess;
      return;
    }
    applyControls();
  }

  async function onAddSite(event) {
    event.preventDefault();

    const pattern = IFE.normalizeSitePattern(els.siteInput.value);
    if (!pattern) {
      showToast(app.t('sitesInvalid'));
      els.siteInput.focus();
      return;
    }
    if (app.settings.sites.indexOf(pattern) !== -1) {
      showToast(app.t('sitesDuplicate'));
      return;
    }
    if (app.settings.sites.length >= IFE.MAX_SITES) {
      showToast(app.t('sitesLimit', { n: IFE.MAX_SITES }));
      return;
    }

    const ok = await updateSettings({
      siteAccess: 'allowlist',
      sites: app.settings.sites.concat(pattern)
    });
    if (!ok) return;

    els.siteInput.value = '';
    applyControls();
    showToast(app.t('sitesAdded'));
  }

  async function onRemoveSite(site) {
    const ok = await updateSettings({
      sites: app.settings.sites.filter(function (item) {
        return item !== site;
      })
    });
    if (!ok) return;

    applyControls();
    showToast(app.t('sitesRemoved'));
  }

  async function updateSettings(patch) {
    await flushSave();
    const response = await sendMessage({ type: 'settings:update', patch: patch });
    if (!response || !response.ok) {
      showToast(app.t('toastError'));
      return false;
    }
    app.settings = IFE.normalizeSettings(response.state.settings);
    return true;
  }

  function onPasswordSettingsChanged() {
    const length = Math.min(64, Math.max(6, Number(els.pwLength.value) || 12));
    els.pwLength.value = String(length);

    const next = {
      length: length,
      upper: els.pwUpper.checked,
      lower: els.pwLower.checked,
      digits: els.pwDigits.checked,
      symbols: els.pwSymbols.checked,
      excludeSimilar: els.pwSimilar.checked
    };

    if (!next.upper && !next.lower && !next.digits && !next.symbols) {
      els.pwLower.checked = true;
      next.lower = true;
      showToast(app.t('passwordNeedOne'));
    }

    app.settings.password = next;
    sendMessage({ type: 'settings:update', patch: { password: next } }).then(function (response) {
      if (!response || !response.ok) showToast(app.t('toastError'));
    });
  }

  async function onGeneratePassword() {
    const password = IFE.generatePassword(app.settings);
    els.pwOutput.value = password;
    els.pwOutput.textContent = password;
    const ok = await copyText(password);
    showToast(ok ? app.t('passwordCopied') : app.t('toastCopyError'));
  }

  async function onExport() {
    if (app.dirty) await flushSave();
    const payload = {
      app: 'formenter',
      version: IFE.VERSION,
      exportedAt: new Date().toISOString(),
      profiles: app.state.profiles,
      activeProfileId: app.state.activeProfileId,
      settings: app.settings
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = 'formenter-backup-' + date + '.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  async function onImportFile() {
    const file = els.importFile.files && els.importFile.files[0];
    els.importFile.value = '';
    if (!file) return;

    let data;
    try {
      data = JSON.parse(await file.text());
    } catch (_) {
      showToast(app.t('importInvalid'));
      return;
    }

    let incoming = null;
    if (Array.isArray(data)) incoming = data;
    else if (data && Array.isArray(data.profiles)) incoming = data.profiles;
    else if (data && data.data && Array.isArray(data.data.profiles)) incoming = data.data.profiles;

    if (!incoming) {
      showToast(app.t('importInvalid'));
      return;
    }

    let imported = IFE.normalizeProfiles(incoming);
    if (!imported.length) {
      showToast(app.t('importInvalid'));
      return;
    }

    if (app.dirty) await flushSave();

    const now = Date.now();
    imported = imported.map(function (profile) {
      profile.updatedAt = now;
      return profile;
    });

    if (els.importMerge.checked) {
      app.state.profiles = IFE.mergeProfiles(app.state.profiles, imported);
    } else {
      app.state.profiles = imported;
    }
    app.state.profiles = app.state.profiles.slice(0, IFE.MAX_PROFILES);

    if (!app.state.profiles.some(function (profile) {
      return profile.id === app.state.activeProfileId;
    })) {
      app.state.activeProfileId = app.state.profiles[0].id;
    }
    app.selectedId = imported[0] ? imported[0].id : app.state.profiles[0].id;
    if (!app.state.profiles.some(function (profile) {
      return profile.id === app.selectedId;
    })) {
      app.selectedId = app.state.profiles[0].id;
    }

    markDirty();
    await flushSave();
    renderProfileList();
    loadSelectedProfile();
    renderStorage();
    showToast(app.t('importSuccess', { n: imported.length }));
  }

  async function onReset() {
    if (!window.confirm(app.t('resetConfirm'))) return;
    const response = await sendMessage({ type: 'state:reset' });
    if (!response || !response.ok) {
      showToast(app.t('toastError'));
      return;
    }
    app.dirty = false;
    adoptState(response.state, { keepSelection: false });
    applyStaticI18n();
    applyControls();
    renderProfileList();
    loadSelectedProfile();
    renderStorage();
    setSaveStatus('saved');
    showToast(app.t('resetDone'));
  }

  function renderStorage() {
    if (!app.state) return;
    let bytes = 0;
    let oversized = false;

    for (const profile of app.state.profiles) {
      const size = IFE.estimateBytes(profile);
      bytes += size;
      if (size > IFE.SYNC_PROFILE_LIMIT) oversized = true;
    }

    const limit = app.settings.syncEnabled ? IFE.SYNC_TOTAL_LIMIT : 5 * 1024 * 1024;
    const percent = Math.min(100, (bytes / limit) * 100);
    els.storageText.textContent = app.t('storageUsageDetail', {
      used: IFE.formatBytes(bytes),
      limit: IFE.formatBytes(limit)
    });
    els.storageBar.style.width = Math.max(percent, bytes > 0 ? 2 : 0) + '%';
    const closeToLimit = app.settings.syncEnabled && percent >= 80;
    els.storageBar.classList.toggle('danger', closeToLimit);
    els.storageWarning.classList.toggle('hidden', !(closeToLimit || (app.settings.syncEnabled && oversized)));
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  function showToast(message) {
    if (!els.toast) return;
    clearTimeout(app.toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add('show');
    app.toastTimer = setTimeout(function () {
      els.toast.classList.remove('show');
    }, 2600);
  }

  async function sendMessage(message) {
    try {
      return await browser.runtime.sendMessage(message);
    } catch (_) {
      return { ok: false };
    }
  }
})();
